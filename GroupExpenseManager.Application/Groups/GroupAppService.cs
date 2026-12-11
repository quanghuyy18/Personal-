using GroupExpenseManager.Application.Interfaces;
using GroupExpenseManager.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;

namespace GroupExpenseManager.Application.Groups
{
    public class GroupAppService : IGroupAppService
    {
        private readonly IApplicationDbContext _context;

        public GroupAppService(IApplicationDbContext context)
        {
            _context = context;
        }

        public async Task<Guid> CreateGroupAsync(CreateGroupDto dto)
        {
            var code = dto.Code?.Trim() ?? string.Empty;
            var name = dto.Name?.Trim() ?? string.Empty;
            var description = dto.Description?.Trim() ?? string.Empty;

            await ValidateGroupAsync(code, name, dto.Amount, dto.ContributorId, excludeId: null);

            var entity = new Group
            {
                Code = code,
                Name = name,
                Description = description,
                Amount = dto.Amount,
                ContributorId = dto.ContributorId,
                IsDelete = 0,
                TextSearch = BuildTextSearch(code, name, description)
            };

            _context.Groups.Add(entity);
            await _context.SaveChangesAsync(default);

            return entity.Id;
        }

        public async Task<List<GroupDto>> GetAllGroupsAsync(string? search)
        {
            var query = _context.Groups
                .AsNoTracking()
                .Where(x => x.IsDelete == 0);

            if (!string.IsNullOrWhiteSpace(search))
            {
                string searchLower = search.Trim().ToLower();
                query = query.Where(x => x.TextSearch.Contains(searchLower));
            }

            return await query
                .OrderByDescending(x => x.CreatedAt)
                .Select(x => new GroupDto
                {
                    Id = x.Id,
                    Code = x.Code,
                    Name = x.Name,
                    Description = x.Description,
                    Amount = x.Amount,
                    ContributorId = x.ContributorId,
                    ContributorName = x.Contributor != null && x.Contributor.IsDelete == 0
                        ? x.Contributor.Name
                        : "N/A"
                })
                .ToListAsync();
        }

        public async Task UpdateGroupAsync(Guid id, UpdateGroupDto dto)
        {
            var entity = await _context.Groups
                .FirstOrDefaultAsync(x => x.Id == id && x.IsDelete == 0);

            if (entity == null)
            {
                throw new KeyNotFoundException($"Không tìm thấy nhóm với id {id}.");
            }

            var code = string.IsNullOrWhiteSpace(dto.Code) ? entity.Code : dto.Code.Trim();
            var name = dto.Name?.Trim() ?? string.Empty;
            var description = dto.Description?.Trim() ?? string.Empty;

            await ValidateGroupAsync(code, name, dto.Amount, dto.ContributorId, excludeId: id);

            entity.Code = code;
            entity.Name = name;
            entity.Description = description;
            entity.Amount = dto.Amount;
            entity.ContributorId = dto.ContributorId;
            entity.TextSearch = BuildTextSearch(code, name, description);

            await _context.SaveChangesAsync(default);
        }

        public async Task DeleteGroupAsync(Guid id)
        {
            var entity = await _context.Groups
                .FirstOrDefaultAsync(x => x.Id == id && x.IsDelete == 0);

            if (entity == null)
            {
                throw new KeyNotFoundException($"Không tìm thấy nhóm với id {id}.");
            }

            entity.IsDelete = 1;
            await _context.SaveChangesAsync(default);
        }

        private async Task ValidateGroupAsync(string code, string name, decimal amount, Guid? contributorId, Guid? excludeId)
        {
            if (string.IsNullOrWhiteSpace(code))
            {
                throw new ArgumentException("Mã nhóm không được để trống.");
            }

            if (string.IsNullOrWhiteSpace(name))
            {
                throw new ArgumentException("Tên nhóm không được để trống.");
            }

            if (amount < 0)
            {
                throw new ArgumentException("Số tiền quỹ không được âm.");
            }

            var codeLower = code.ToLower();
            var duplicateCode = await _context.Groups
                .AsNoTracking()
                .AnyAsync(x => x.IsDelete == 0 && x.Code.ToLower() == codeLower && (!excludeId.HasValue || x.Id != excludeId.Value));

            if (duplicateCode)
            {
                throw new ArgumentException($"Mã nhóm '{code}' đã tồn tại.");
            }

            if (contributorId.HasValue)
            {
                var contributorExists = await _context.Users
                    .AsNoTracking()
                    .AnyAsync(x => x.Id == contributorId.Value && x.IsDelete == 0);

                if (!contributorExists)
                {
                    throw new ArgumentException("Người đóng góp không tồn tại hoặc đã bị xóa.");
                }
            }
        }

        private static string BuildTextSearch(string code, string name, string description)
        {
            return $"{code} {name} {description}".Trim().ToLower();
        }
    }
}
