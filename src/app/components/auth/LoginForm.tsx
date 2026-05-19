import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router';
import { Card } from '../ui/card';
import { Input } from '../ui/input';
import { Button } from '../ui/button';
import { Label } from '../ui/label';
import { useAuth } from '../../contexts/AuthContext';
import { getDefaultAuthenticatedRoute } from '../../lib/roleRouting';

interface LoginFormProps {
  onShowSignUp?: () => void;
}

export function LoginForm({ onShowSignUp }: LoginFormProps) {
  const { login, isLoading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const from = location.state?.from?.pathname || "/app";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    
    try {
      const loggedInUser = await login(email, password);
      navigate(from === '/app' ? getDefaultAuthenticatedRoute(loggedInUser.role) : from, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed. Please try again.');
    }
  };

  // Quick login for demo
  const handleDemoLogin = async (role: string) => {
    const demoAccounts: Record<string, { email: string; password: string; name: string }> = {
      superadmin: { email: 'superadmin@postflow.com', password: 'demo123', name: 'SuperAdmin' },
      admin: { email: 'admin@postflow.com', password: 'demo123', name: 'Admin' },
      producer: { email: 'producer@postflow.com', password: 'demo123', name: 'Producer' },
      editor: { email: 'editor@postflow.com', password: 'demo123', name: 'Editor' },
      colorist: { email: 'colorist@postflow.com', password: 'demo123', name: 'Colorist' },
      vfx: { email: 'vfx@postflow.com', password: 'demo123', name: 'VFX Artist' },
      sound: { email: 'sound@postflow.com', password: 'demo123', name: 'Sound Designer' },
      music: { email: 'music@postflow.com', password: 'demo123', name: 'Music Composer' },
      client: { email: 'client@studio.com', password: 'demo123', name: 'Client' },
      viewer: { email: 'viewer@postflow.com', password: 'demo123', name: 'Viewer' }
    };

    const account = demoAccounts[role];
    if (!account) return;
    
    setEmail(account.email);
    setPassword(account.password);
    try {
      const loggedInUser = await login(account.email, account.password);
      navigate(from === '/app' ? getDefaultAuthenticatedRoute(loggedInUser.role) : from, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Demo login failed.');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-8 bg-gradient-to-br from-indigo-50 via-purple-50 to-pink-50 dark:from-gray-900 dark:to-gray-800">
      <Card className="w-full max-w-md p-8 shadow-lg">
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-2xl mx-auto mb-4 flex items-center justify-center">
            <span className="text-3xl">🎬</span>
          </div>
          <h1 className="text-3xl font-bold mb-2">PostFlow</h1>
          <p className="text-muted-foreground">
            Production marketplace, staffing, review, delivery, and participation tracking
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              placeholder="your@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              disabled={isLoading}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="password">Password</Label>
            <Input
              id="password"
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              disabled={isLoading}
            />
          </div>

          {error && (
            <div className="text-sm text-destructive bg-destructive/10 p-3 rounded-lg">
              {error}
            </div>
          )}

          <Button type="submit" className="w-full" disabled={isLoading}>
            {isLoading ? 'Logging in...' : 'Login'}
          </Button>

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-border"></div>
            </div>
            <div className="relative flex justify-center text-xs">
              <span className="bg-card px-2 text-muted-foreground">DEMO ACCOUNTS</span>
            </div>
          </div>

          <div className="space-y-2">
            <Button 
              type="button" 
              variant="outline" 
              className="w-full justify-start border-purple-500/50 bg-purple-500/5"
              onClick={() => handleDemoLogin('superadmin')}
              disabled={isLoading}
            >
              <span className="mr-2">⚡</span>
              <div className="text-left flex-1">
                <div className="font-semibold text-sm text-purple-600">SuperAdmin</div>
                <div className="text-xs text-muted-foreground">Platform analytics, pricing config & system controls</div>
              </div>
            </Button>

            <Button 
              type="button" 
              variant="outline" 
              className="w-full justify-start"
              onClick={() => handleDemoLogin('admin')}
              disabled={isLoading}
            >
              <span className="mr-2">👤</span>
              <div className="text-left flex-1">
                <div className="font-semibold text-sm">Admin</div>
                <div className="text-xs text-muted-foreground">Organization admin with full permissions</div>
              </div>
            </Button>

            <Button 
              type="button" 
              variant="outline" 
              className="w-full justify-start"
              onClick={() => handleDemoLogin('producer')}
              disabled={isLoading}
            >
              <span className="mr-2">🎬</span>
              <div className="text-left flex-1">
                <div className="font-semibold text-sm">Producer</div>
                <div className="text-xs text-muted-foreground">Oversee production and manage projects</div>
              </div>
            </Button>

            <Button 
              type="button" 
              variant="outline" 
              className="w-full justify-start"
              onClick={() => handleDemoLogin('editor')}
              disabled={isLoading}
            >
              <span className="mr-2">✏️</span>
              <div className="text-left flex-1">
                <div className="font-semibold text-sm">Editor</div>
                <div className="text-xs text-muted-foreground">Can edit projects & collaborate</div>
              </div>
            </Button>

            <Button 
              type="button" 
              variant="outline" 
              className="w-full justify-start"
              onClick={() => handleDemoLogin('colorist')}
              disabled={isLoading}
            >
              <span className="mr-2">🎨</span>
              <div className="text-left flex-1">
                <div className="font-semibold text-sm">Colorist</div>
                <div className="text-xs text-muted-foreground">Adjust color grading and correction</div>
              </div>
            </Button>

            <Button 
              type="button" 
              variant="outline" 
              className="w-full justify-start"
              onClick={() => handleDemoLogin('vfx')}
              disabled={isLoading}
            >
              <span className="mr-2">эффекты</span>
              <div className="text-left flex-1">
                <div className="font-semibold text-sm">VFX Artist</div>
                <div className="text-xs text-muted-foreground">Create and manage visual effects</div>
              </div>
            </Button>

            <Button 
              type="button" 
              variant="outline" 
              className="w-full justify-start"
              onClick={() => handleDemoLogin('sound')}
              disabled={isLoading}
            >
              <span className="mr-2">🎧</span>
              <div className="text-left flex-1">
                <div className="font-semibold text-sm">Sound Designer</div>
                <div className="text-xs text-muted-foreground">Design and edit sound elements</div>
              </div>
            </Button>

            <Button 
              type="button" 
              variant="outline" 
              className="w-full justify-start"
              onClick={() => handleDemoLogin('music')}
              disabled={isLoading}
            >
              <span className="mr-2">🎵</span>
              <div className="text-left flex-1">
                <div className="font-semibold text-sm">Music Composer</div>
                <div className="text-xs text-muted-foreground">Compose and edit music tracks</div>
              </div>
            </Button>

            <Button 
              type="button" 
              variant="outline" 
              className="w-full justify-start"
              onClick={() => handleDemoLogin('client')}
              disabled={isLoading}
            >
              <span className="mr-2">👁️</span>
              <div className="text-left flex-1">
                <div className="font-semibold text-sm">Client (View Only)</div>
                <div className="text-xs text-muted-foreground">Review & approve content only</div>
              </div>
            </Button>

            <Button 
              type="button" 
              variant="outline" 
              className="w-full justify-start"
              onClick={() => handleDemoLogin('viewer')}
              disabled={isLoading}
            >
              <span className="mr-2">🔍</span>
              <div className="text-left flex-1">
                <div className="font-semibold text-sm">Viewer</div>
                <div className="text-xs text-muted-foreground">View projects and content</div>
              </div>
            </Button>
          </div>
        </form>

        {onShowSignUp && (
          <div className="mt-6 text-center">
            <p className="text-sm text-muted-foreground mb-2">
              Don't have an account?
            </p>
            <Button 
              type="button" 
              variant="link" 
              onClick={onShowSignUp}
              className="text-primary"
            >
              Create Account →
            </Button>
          </div>
        )}

        <div className="mt-6 pt-6 border-t border-border">
          <div className="bg-indigo-500/10 border border-indigo-500/20 rounded-lg p-4">
            <div className="text-sm">
              <div className="font-semibold text-indigo-600 mb-1">🔒 Zero-Knowledge Architecture</div>
              <p className="text-muted-foreground text-xs">
                PostFlow never stores your media files. We only stream from your existing cloud storage.
              </p>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}