using GroupExpenseManager.Application.Interfaces;
using GroupExpenseManager.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;

namespace GroupExpenseManager.Application.Expenses
{
    public class ExpenseAppService : IExpenseAppService
    {
        private readonly IApplicationDbContext _context;

        public ExpenseAppService(IApplicationDbContext context)
        {
            _context = context;
        }

        public async Task<Guid> CreateExpenseAsync(CreateExpenseDto dto)
        {
            await ValidateExpenseAsync(dto.Title, dto.Amount, dto.GroupId, dto.PaidById, dto.Splits);

            var entity = new Expense
            {
                Title = dto.Title.Trim(),
                Amount = dto.Amount,
                Date = dto.Date == default ? DateTime.Now : dto.Date,
                GroupId = dto.GroupId,
                PaidById = dto.PaidById,
                ImagePath = string.IsNullOrWhiteSpace(dto.ImagePath) ? null : dto.ImagePath.Trim(),
                Splits = dto.Splits.Select(s => new ExpenseSplit
                {
                    UserId = s.UserId,
                    OwedAmount = s.OwedAmount
                }).ToList()
            };

            _context.Expenses.Add(entity);
            await _context.SaveChangesAsync(default);

            return entity.Id;
        }

        public async Task<List<ExpenseDto>> GetExpensesAsync(Guid groupId, DateTime? date = null)
        {
            var query = _context.Expenses
                .AsNoTracking()
                .Where(x => x.GroupId == groupId && x.Group.IsDelete == 0);

            if (date.HasValue)
            {
                var start = date.Value.Date;
                var end = start.AddDays(1);
                query = query.Where(x => x.Date >= start && x.Date < end);
            }

            return await query
                .OrderByDescending(x => x.Date)
                .Select(x => new ExpenseDto
                {
                    Id = x.Id,
                    Title = x.Title,
                    Amount = x.Amount,
                    Date = x.Date,
                    IsSettled = x.IsSettled,
                    ImagePath = x.ImagePath,
                    PaidById = x.PaidById,
                    PaidByName = x.PaidBy != null && x.PaidBy.IsDelete == 0 ? x.PaidBy.Name : "N/A",
                    Splits = x.Splits
                        .Where(s => s.User != null && s.User.IsDelete == 0)
                        .Select(s => new ExpenseSplitDto
                        {
                            UserId = s.UserId,
                            UserName = s.User != null ? s.User.Name : "N/A",
                            OwedAmount = s.OwedAmount
                        }).ToList()
                })
                .ToListAsync();
        }

        public async Task UpdateExpenseAsync(Guid id, UpdateExpenseDto dto)
        {
            var entity = await _context.Expenses
                .Include(x => x.Splits)
                .FirstOrDefaultAsync(x => x.Id == id);

            if (entity == null)
            {
                throw new KeyNotFoundException($"Không tìm thấy khoản chi với id {id}.");
            }

            if (entity.IsSettled)
            {
                throw new ArgumentException("Không thể chỉnh sửa khoản chi đã được quyết toán.");
            }

            await ValidateExpenseAsync(dto.Title, dto.Amount, entity.GroupId, dto.PaidById, dto.Splits);

            entity.Title = dto.Title.Trim();
            entity.Amount = dto.Amount;
            entity.Date = dto.Date == default ? entity.Date : dto.Date;
            entity.PaidById = dto.PaidById;
            entity.ImagePath = string.IsNullOrWhiteSpace(dto.ImagePath) ? null : dto.ImagePath.Trim();

            _context.ExpenseSplits.RemoveRange(entity.Splits);
            entity.Splits = dto.Splits.Select(s => new ExpenseSplit
            {
                ExpenseId = entity.Id,
                UserId = s.UserId,
                OwedAmount = s.OwedAmount
            }).ToList();

            await _context.SaveChangesAsync(default);
        }

        public async Task DeleteExpenseAsync(Guid id)
        {
            var entity = await _context.Expenses
                .FirstOrDefaultAsync(x => x.Id == id);

            if (entity == null)
            {
                throw new KeyNotFoundException($"Không tìm thấy khoản chi với id {id}.");
            }

            _context.Expenses.Remove(entity);
            await _context.SaveChangesAsync(default);
        }

        public async Task<List<SettlementDto>> GetSettlementsAsync(Guid groupId)
        {
            var groupExists = await _context.Groups
                .AsNoTracking()
                .AnyAsync(x => x.Id == groupId && x.IsDelete == 0);

            if (!groupExists)
            {
                throw new KeyNotFoundException($"Không tìm thấy nhóm với id {groupId}.");
            }

            var activeUsers = await _context.Users
                .AsNoTracking()
                .Where(x => x.IsDelete == 0)
                .ToDictionaryAsync(x => x.Id, x => x.Name);

            var activeUserIds = activeUsers.Keys.ToHashSet();

            var expenses = await _context.Expenses
                .AsNoTracking()
                .Include(x => x.Splits)
                .Where(x => x.GroupId == groupId && !x.IsSettled)
                .ToListAsync();

            var debts = new Dictionary<Guid, Dictionary<Guid, decimal>>();

            foreach (var exp in expenses)
            {
                Guid payerId = exp.PaidById;
                if (payerId == Guid.Empty || !activeUserIds.Contains(payerId)) continue;

                foreach (var split in exp.Splits)
                {
                    Guid debtorId = split.UserId;
                    if (!activeUserIds.Contains(debtorId) || debtorId == payerId) continue;

                    if (!debts.TryGetValue(debtorId, out var debtorMap))
                    {
                        debtorMap = new Dictionary<Guid, decimal>();
                        debts[debtorId] = debtorMap;
                    }

                    debtorMap[payerId] = debtorMap.GetValueOrDefault(payerId) + split.OwedAmount;
                }
            }

            var settlements = new List<SettlementDto>();
            var processedPairs = new HashSet<(Guid, Guid)>();

            foreach (var debtorId in debts.Keys.ToList())
            {
                foreach (var creditorId in debts[debtorId].Keys.ToList())
                {
                    if (processedPairs.Contains((debtorId, creditorId)) || processedPairs.Contains((creditorId, debtorId)))
                    {
                        continue;
                    }

                    decimal aOwesB = debts[debtorId][creditorId];
                    decimal bOwesA = debts.TryGetValue(creditorId, out var reverseMap)
                        ? reverseMap.GetValueOrDefault(debtorId)
                        : 0m;

                    if (aOwesB > bOwesA)
                    {
                        decimal netDebt = Math.Round(aOwesB - bOwesA, 2);
                        if (netDebt > 0.01m)
                        {
                            settlements.Add(new SettlementDto
                            {
                                FromUserName = activeUsers.GetValueOrDefault(debtorId, "N/A"),
                                ToUserName = activeUsers.GetValueOrDefault(creditorId, "N/A"),
                                Amount = netDebt
                            });
                        }
                    }
                    else if (bOwesA > aOwesB)
                    {
                        decimal netDebt = Math.Round(bOwesA - aOwesB, 2);
                        if (netDebt > 0.01m)
                        {
                            settlements.Add(new SettlementDto
                            {
                                FromUserName = activeUsers.GetValueOrDefault(creditorId, "N/A"),
                                ToUserName = activeUsers.GetValueOrDefault(debtorId, "N/A"),
                                Amount = netDebt
                            });
                        }
                    }

                    processedPairs.Add((debtorId, creditorId));
                }
            }

            return settlements;
        }

        public async Task SettleAllExpensesAsync(Guid groupId)
        {
            var groupExists = await _context.Groups
                .AsNoTracking()
                .AnyAsync(x => x.Id == groupId && x.IsDelete == 0);

            if (!groupExists)
            {
                throw new KeyNotFoundException($"Không tìm thấy nhóm với id {groupId}.");
            }

            var expenses = await _context.Expenses
                .Where(x => x.GroupId == groupId && !x.IsSettled)
                .ToListAsync();

            foreach (var expense in expenses)
            {
                expense.IsSettled = true;
            }

            await _context.SaveChangesAsync(default);
        }

        private async Task ValidateExpenseAsync(
            string title,
            decimal amount,
            Guid groupId,
            Guid paidById,
            List<CreateExpenseSplitDto>? splits)
        {
            if (string.IsNullOrWhiteSpace(title))
            {
                throw new ArgumentException("Tiêu đề khoản chi không được để trống.");
            }

            if (amount <= 0)
            {
                throw new ArgumentException("Số tiền phải lớn hơn 0.");
            }

            if (splits == null || splits.Count == 0)
            {
                throw new ArgumentException("Phải có ít nhất một người tham gia để chia tiền.");
            }

            if (splits.Any(s => s.OwedAmount < 0))
            {
                throw new ArgumentException("Số tiền chia không được âm.");
            }

            var groupExists = await _context.Groups
                .AsNoTracking()
                .AnyAsync(x => x.Id == groupId && x.IsDelete == 0);

            if (!groupExists)
            {
                throw new KeyNotFoundException($"Không tìm thấy nhóm với id {groupId}.");
            }

            var requiredUserIds = splits.Select(s => s.UserId).Append(paidById).Distinct().ToList();
            var validUserCount = await _context.Users
                .AsNoTracking()
                .CountAsync(x => requiredUserIds.Contains(x.Id) && x.IsDelete == 0);

            if (validUserCount != requiredUserIds.Count)
            {
                throw new ArgumentException("Người trả hoặc thành viên chia tiền không tồn tại hoặc đã bị xóa.");
            }
        }
    }
}
