import { Card } from '../ui/card';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { Users, Plus, Filter } from 'lucide-react';
import { Input } from '../ui/input';
import { toast } from 'sonner';
import { mockUsers } from '../../lib/mockData';

interface AllUsersPageProps {
  selectedOrgId: string;
}

export function AllUsersPage({ selectedOrgId }: AllUsersPageProps) {
  const users = mockUsers.map(u => ({
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role,
    status: 'Active',
    projects: Math.floor(Math.random() * 8) + 1,
    lastActive: `${Math.floor(Math.random() * 60) + 1} minutes ago`,
    avatar: u.name.split(' ').map(n => n[0]).join(''),
  }));

  return (
    <div className="space-y-6 w-full">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <Users className="w-6 h-6" />
            All Users
          </h2>
          <p className="text-sm text-muted-foreground mt-1">
            Manage users across all organizations
          </p>
        </div>
        <Button onClick={() => toast.info('Add User', { description: 'User provisioning will be available when connected to a backend.' })}>
          <Plus className="w-4 h-4 mr-2" />
          Add User
        </Button>
      </div>

      {/* Search and Filter */}
      <Card className="p-4">
        <div className="flex gap-3">
          <div className="flex-1">
            <Input placeholder="Search users..." className="w-full" />
          </div>
          <Button variant="outline" onClick={() => toast.info('Filters', { description: 'Advanced filtering will be available in a future update.' })}>
            <Filter className="w-4 h-4 mr-2" />
            Filter
          </Button>
        </div>
      </Card>

      {/* Users Table */}
      <Card>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="border-b">
              <tr>
                <th className="text-left p-4 font-semibold">Name</th>
                <th className="text-left p-4 font-semibold">Email</th>
                <th className="text-left p-4 font-semibold">Role</th>
                <th className="text-left p-4 font-semibold">Projects</th>
                <th className="text-left p-4 font-semibold">Last Active</th>
                <th className="text-left p-4 font-semibold">Status</th>
                <th className="text-left p-4 font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.id} className="border-b last:border-0 hover:bg-muted/50">
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs">
                        {user.avatar}
                      </div>
                      <span className="font-medium">{user.name}</span>
                    </div>
                  </td>
                  <td className="p-4 text-muted-foreground">{user.email}</td>
                  <td className="p-4">
                    <Badge variant="secondary">{user.role}</Badge>
                  </td>
                  <td className="p-4">{user.projects}</td>
                  <td className="p-4 text-sm text-muted-foreground">{user.lastActive}</td>
                  <td className="p-4">
                    <Badge
                      variant="secondary"
                      className={
                        user.status === 'Active'
                          ? 'bg-green-500/10 text-green-600'
                          : 'bg-gray-500/10 text-gray-600'
                      }
                    >
                      {user.status}
                    </Badge>
                  </td>
                  <td className="p-4">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => toast(`Editing user: ${user.name}`)}
                    >
                      Edit
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}