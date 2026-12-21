import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { adminService } from '@/services';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { getRoleLabel } from '@/lib/utils';
import { getApiErrorMessage } from '@/lib/apiError';
import { RefreshCw } from 'lucide-react';

interface AdminUser {
  id: string;
  email: string;
  role: string;
  status: string;
  profile?: { fullName?: string; name?: string; registerNumber?: string; employeeId?: string };
}

export default function AdminUsersPage() {
  const queryClient = useQueryClient();
  const [roleFilter,     setRoleFilter]     = useState('');
  const [statusFilter,   setStatusFilter]   = useState('');
  const [searchInput,    setSearchInput]    = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  // Debounce — wait 400ms after user stops typing before hitting API
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(searchInput.trim()), 400);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const { data, isLoading, isFetching } = useQuery({
    queryKey: ['admin-users', roleFilter, statusFilter, debouncedSearch],
    queryFn: () => {
      const params: Record<string, string> = {};
      if (roleFilter)      params.role   = roleFilter;
      if (statusFilter)    params.status = statusFilter;
      if (debouncedSearch) params.search = debouncedSearch;
      return adminService.getUsers(params).then((r) => r.data);
    },
    // Keep previous data visible while fetching new results (no flash of empty)
    placeholderData: (prev) => prev,
    staleTime: 30_000,
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      status === 'active'
        ? adminService.activateUser(id)
        : adminService.updateUserStatus(id, status),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-users'] }),
    onError: (err) => alert(getApiErrorMessage(err)),
  });

  const users: AdminUser[] = data?.users ?? [];

  const displayName = (u: AdminUser) =>
    u.profile?.fullName || u.profile?.name || u.email;

  const statusVariant = (status: string): 'success' | 'warning' | 'danger' | 'secondary' => {
    if (status === 'active')    return 'success';
    if (status === 'pending')   return 'warning';
    if (status === 'suspended') return 'danger';
    return 'secondary';
  };

  const showLoading = isLoading && !data;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">User Management</h1>
        <p className="text-muted-foreground text-sm">Activate, deactivate, or manage registered accounts</p>
      </div>

      {/* Filters — all have stable IDs for Selenium/Appium targeting */}
      <Card>
        <CardContent className="pt-4 flex flex-wrap gap-3 items-end">
          <Input
            id="user-search-input"
            data-testid="user-search-input"
            aria-label="Search users"
            placeholder="Search by name or email..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            className="max-w-xs"
          />
          <Select
            id="role-filter"
            data-testid="role-filter"
            aria-label="Filter by role"
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
          >
            <option value="">All roles</option>
            {['student', 'faculty', 'mentor', 'hod', 'principal', 'security', 'admin'].map((r) => (
              <option key={r} value={r}>{getRoleLabel(r)}</option>
            ))}
          </Select>
          <Select
            id="status-filter"
            data-testid="status-filter"
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="">All statuses</option>
            <option value="pending">Pending</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="suspended">Suspended</option>
          </Select>
          {/* WEB-042: #target-btn — search/apply filter button with explicit ID */}
          <Button
            id="target-btn"
            data-testid="target-btn"
            aria-label="Apply filters"
            variant="outline"
            size="sm"
            onClick={() => setDebouncedSearch(searchInput.trim())}
            disabled={isFetching}
          >
            {isFetching
              ? <RefreshCw className="h-3.5 w-3.5 animate-spin" />
              : 'Search'
            }
          </Button>
        </CardContent>
      </Card>

      {/* Table */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            Users ({data?.pagination?.total ?? users.length})
            {isFetching && !showLoading && (
              <RefreshCw className="h-3.5 w-3.5 animate-spin text-muted-foreground" />
            )}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {showLoading ? (
            /* Skeleton rows while initial data loads — prevents Selenium "element not found" */
            <div
              data-testid="users-loading"
              aria-busy="true"
              className="space-y-3 py-2"
            >
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="h-10 rounded-lg skeleton" />
              ))}
            </div>
          ) : users.length === 0 ? (
            <p
              data-testid="users-empty"
              className="text-muted-foreground py-4"
            >
              No users found{debouncedSearch ? ` for "${debouncedSearch}"` : ''}
            </p>
          ) : (
            <div
              data-testid="users-table"
              aria-busy={isFetching}
              className="overflow-x-auto"
            >
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-muted-foreground">
                    <th className="pb-3 pr-4 font-medium">Name</th>
                    <th className="pb-3 pr-4 font-medium">Email</th>
                    <th className="pb-3 pr-4 font-medium">Role</th>
                    <th className="pb-3 pr-4 font-medium">Status</th>
                    <th className="pb-3 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((user) => (
                    <tr
                      key={user.id}
                      data-testid={`user-row-${user.id}`}
                      className="border-b last:border-0 hover:bg-accent/30 transition-colors"
                    >
                      <td className="py-3 pr-4 font-medium">{displayName(user)}</td>
                      <td className="py-3 pr-4 text-muted-foreground">{user.email}</td>
                      <td className="py-3 pr-4 capitalize">{getRoleLabel(user.role)}</td>
                      <td className="py-3 pr-4">
                        <Badge variant={statusVariant(user.status)}>{user.status}</Badge>
                      </td>
                      <td className="py-3 flex flex-wrap gap-2">
                        {user.status !== 'active' && (
                          <Button
                            size="sm"
                            data-testid={`activate-btn-${user.id}`}
                            onClick={() => statusMutation.mutate({ id: user.id, status: 'active' })}
                            disabled={statusMutation.isPending}
                          >
                            Activate
                          </Button>
                        )}
                        {user.status === 'active' && (
                          <Button
                            size="sm"
                            variant="outline"
                            data-testid={`deactivate-btn-${user.id}`}
                            onClick={() => statusMutation.mutate({ id: user.id, status: 'inactive' })}
                            disabled={statusMutation.isPending}
                          >
                            Deactivate
                          </Button>
                        )}
                        {user.status !== 'suspended' && user.role !== 'admin' && (
                          <Button
                            size="sm"
                            variant="outline"
                            data-testid={`suspend-btn-${user.id}`}
                            className="text-destructive hover:bg-destructive/10"
                            onClick={() => statusMutation.mutate({ id: user.id, status: 'suspended' })}
                            disabled={statusMutation.isPending}
                          >
                            Suspend
                          </Button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
