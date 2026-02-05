import React, { useState, useEffect } from "react";
import { useAuth } from "@/context/AuthContext";
import axios from "axios";
import {
  Users,
  Plus,
  Trash2,
  Loader2,
  Shield,
  User,
  UserCog,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { toast } from "sonner";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const ROLE_ICONS = {
  admin: Shield,
  supervisor: UserCog,
  operator: User,
};

const ROLE_COLORS = {
  admin: "bg-red-100 text-red-700 border-red-200",
  supervisor: "bg-amber-100 text-amber-700 border-amber-200",
  operator: "bg-green-100 text-green-700 border-green-200",
};

const UserManagement = () => {
  const { getAuthHeaders, user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [newUser, setNewUser] = useState({
    username: "",
    password: "",
    full_name: "",
    role: "operator",
  });

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      const response = await axios.get(`${API}/auth/users`, {
        headers: getAuthHeaders(),
      });
      setUsers(response.data);
    } catch (error) {
      console.error("Users fetch error:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateUser = async () => {
    if (!newUser.username || !newUser.password || !newUser.full_name) {
      toast.error("Please fill all required fields");
      return;
    }

    if (newUser.password.length < 6) {
      toast.error("Password must be at least 6 characters");
      return;
    }

    setIsCreating(true);
    try {
      await axios.post(`${API}/auth/register`, newUser, {
        headers: getAuthHeaders(),
      });
      toast.success("User created successfully!");
      fetchUsers();
      setShowCreateDialog(false);
      setNewUser({
        username: "",
        password: "",
        full_name: "",
        role: "operator",
      });
    } catch (error) {
      console.error("Create user error:", error);
      toast.error(error.response?.data?.detail || "Failed to create user");
    } finally {
      setIsCreating(false);
    }
  };

  const handleDeleteUser = async (userId, username) => {
    try {
      await axios.delete(`${API}/auth/users/${userId}`, {
        headers: getAuthHeaders(),
      });
      toast.success(`User "${username}" deleted`);
      fetchUsers();
    } catch (error) {
      console.error("Delete user error:", error);
      toast.error(error.response?.data?.detail || "Failed to delete user");
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="loading-spinner"></div>
      </div>
    );
  }

  return (
    <div className="container-industrial">
      <div className="mb-6 flex items-start justify-between">
        <div>
          <h1 className="section-heading text-slate-900 flex items-center gap-3">
            <Users className="h-10 w-10 text-amber-500" />
            USER MANAGEMENT
          </h1>
          <p className="text-slate-600 text-lg mt-2">
            Manage system users and roles
          </p>
        </div>

        {/* Create User Button */}
        <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
          <DialogTrigger asChild>
            <Button
              className="btn-industrial bg-slate-900 text-white hover:bg-slate-800"
              data-testid="create-user-btn"
            >
              <Plus className="mr-2 h-5 w-5" />
              ADD USER
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Create New User</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 pt-4">
              <div className="space-y-2">
                <Label className="status-label">Username *</Label>
                <Input
                  value={newUser.username}
                  onChange={(e) =>
                    setNewUser((prev) => ({
                      ...prev,
                      username: e.target.value.toLowerCase(),
                    }))
                  }
                  placeholder="johndoe"
                  className="input-industrial"
                  autoComplete="off"
                  data-testid="new-user-username"
                />
              </div>

              <div className="space-y-2">
                <Label className="status-label">Full Name *</Label>
                <Input
                  value={newUser.full_name}
                  onChange={(e) =>
                    setNewUser((prev) => ({ ...prev, full_name: e.target.value }))
                  }
                  placeholder="John Doe"
                  className="input-industrial"
                  autoComplete="off"
                  data-testid="new-user-fullname"
                />
              </div>

              <div className="space-y-2">
                <Label className="status-label">Password *</Label>
                <Input
                  type="password"
                  value={newUser.password}
                  onChange={(e) =>
                    setNewUser((prev) => ({ ...prev, password: e.target.value }))
                  }
                  placeholder="Minimum 6 characters"
                  className="input-industrial"
                  autoComplete="off"
                  data-testid="new-user-password"
                />
              </div>

              <div className="space-y-2">
                <Label className="status-label">Role *</Label>
                <Select
                  value={newUser.role}
                  onValueChange={(value) =>
                    setNewUser((prev) => ({ ...prev, role: value }))
                  }
                >
                  <SelectTrigger className="input-industrial" data-testid="new-user-role">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="operator">Operator</SelectItem>
                    <SelectItem value="supervisor">Supervisor</SelectItem>
                    <SelectItem value="admin">Admin</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="bg-slate-100 p-4 rounded-sm text-sm">
                <p className="font-bold text-slate-700 mb-2">Role Permissions:</p>
                <ul className="text-slate-600 space-y-1">
                  <li>
                    <strong>Operator:</strong> Register slabs, dispatch
                  </li>
                  <li>
                    <strong>Supervisor:</strong> All operator + delete slabs
                  </li>
                  <li>
                    <strong>Admin:</strong> Full access including user management
                  </li>
                </ul>
              </div>

              <Button
                onClick={handleCreateUser}
                disabled={isCreating}
                className="w-full btn-industrial bg-slate-900 text-white hover:bg-slate-800"
                data-testid="submit-create-user"
              >
                {isCreating ? (
                  <>
                    <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                    Creating...
                  </>
                ) : (
                  "CREATE USER"
                )}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Users List */}
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
        {users.map((user) => {
          const RoleIcon = ROLE_ICONS[user.role] || User;
          return (
            <div
              key={user.id}
              className="bg-white p-6 rounded-sm shadow-sm border-l-4 border-slate-900"
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div
                    className={`w-12 h-12 rounded-full flex items-center justify-center ${
                      ROLE_COLORS[user.role]
                    }`}
                  >
                    <RoleIcon className="h-6 w-6" />
                  </div>
                  <div>
                    <p className="font-bold text-slate-900">{user.full_name}</p>
                    <p className="text-sm text-slate-500">@{user.username}</p>
                  </div>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between">
                <span
                  className={`px-3 py-1 rounded-sm text-xs font-bold uppercase border ${
                    ROLE_COLORS[user.role]
                  }`}
                >
                  {user.role}
                </span>

                {user.username !== currentUser?.username &&
                  user.username !== "admin" && (
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-red-500 hover:text-red-700 hover:bg-red-50"
                          data-testid={`delete-user-${user.id}`}
                        >
                          <Trash2 className="h-5 w-5" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Delete User?</AlertDialogTitle>
                          <AlertDialogDescription>
                            Are you sure you want to delete user "{user.full_name}"?
                            This action cannot be undone.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={() => handleDeleteUser(user.id, user.username)}
                            className="bg-red-600 hover:bg-red-700"
                          >
                            Delete
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  )}
              </div>

              <p className="text-xs text-slate-400 mt-4">
                Created: {new Date(user.created_at).toLocaleDateString()}
              </p>
            </div>
          );
        })}
      </div>

      {users.length === 0 && (
        <div className="bg-white p-12 rounded-sm shadow-sm text-center">
          <Users className="h-16 w-16 text-slate-300 mx-auto mb-4" />
          <h3 className="text-xl font-bold text-slate-500">No Users Yet</h3>
          <p className="text-slate-400 mt-2">
            Create your first user to get started
          </p>
        </div>
      )}
    </div>
  );
};

export default UserManagement;
