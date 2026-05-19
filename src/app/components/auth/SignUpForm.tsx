import { useState } from 'react';
import { useNavigate } from 'react-router';
import { Card } from '../ui/card';
import { Input } from '../ui/input';
import { Button } from '../ui/button';
import { Label } from '../ui/label';
import { Check } from 'lucide-react';
import { toast } from "sonner@2.0.3";
import { useAuth } from '../../contexts/AuthContext';
import { getDefaultAuthenticatedRoute } from '../../lib/roleRouting';

interface SignUpFormProps {
  onBackToLogin?: () => void;
}

export function SignUpForm({ onBackToLogin }: SignUpFormProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [orgName, setOrgName] = useState('');
  const [selectedTier, setSelectedTier] = useState<'free' | 'starter' | 'professional' | 'enterprise'>('professional');
  const [isLoading, setIsLoading] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();

  const handleBackToLogin = () => {
    if (onBackToLogin) {
      onBackToLogin();
      return;
    }
    navigate('/login');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      const registeredUser = await register({
        email,
        password,
        orgName,
        name: orgName,
        selectedTier,
      });
      toast.success('Mock account created', {
        description: `Organization "${orgName}" was created locally for this browser.`,
      });
      navigate(getDefaultAuthenticatedRoute(registeredUser.role), { replace: true });
    } catch (error) {
      toast.error('Could not create mock account', {
        description: error instanceof Error ? error.message : 'Please try again.',
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-8 bg-gradient-to-br from-indigo-50 via-purple-50 to-pink-50 dark:from-gray-900 dark:to-gray-800">
      <div className="w-full px-6 md:px-12">
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-2xl mx-auto mb-4 flex items-center justify-center">
            <span className="text-3xl">🎬</span>
          </div>
          <h1 className="text-3xl font-bold mb-2">Create Your PostFlow Account</h1>
          <p className="text-muted-foreground">
            Choose your plan and start collaborating today
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Left Side - Signup Form */}
          <Card className="p-8 shadow-lg">
            <h2 className="text-xl font-semibold mb-6">Account Details</h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="org-name">Organization Name</Label>
                <Input
                  id="org-name"
                  placeholder="Your Studio Name"
                  value={orgName}
                  onChange={(e) => setOrgName(e.target.value)}
                  required
                  disabled={isLoading}
                />
              </div>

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

              <div className="pt-4">
                <div className="bg-green-500/10 border border-green-500/20 rounded-lg p-4 mb-4">
                  <div className="text-sm">
                    <div className="font-semibold text-green-600 mb-1">
                      ✓ Selected Plan: {selectedTier.charAt(0).toUpperCase() + selectedTier.slice(1)}
                    </div>
                    <p className="text-muted-foreground text-xs">
                      {selectedTier === 'free' && 'Perfect for trying out PostFlow'}
                      {selectedTier === 'starter' && 'Great for small teams and indie projects'}
                      {selectedTier === 'professional' && 'Best for production studios and growing teams'}
                      {selectedTier === 'enterprise' && 'Custom solutions for large organizations'}
                    </p>
                  </div>
                </div>

                <Button type="submit" className="w-full mb-3" disabled={isLoading}>
                  {isLoading ? 'Creating Account...' : 'Create Account'}
                </Button>

                <Button 
                  type="button" 
                  variant="outline" 
                  className="w-full"
                  onClick={handleBackToLogin}
                >
                  Back to Login
                </Button>
              </div>
            </form>
          </Card>

          {/* Right Side - Pricing Tiers */}
          <div className="space-y-4">
            <h2 className="text-xl font-semibold mb-4">Select Your Plan</h2>
            
            {/* Free Tier */}
            <button
              type="button"
              onClick={() => setSelectedTier('free')}
              className={`w-full p-6 rounded-lg border-2 transition-all text-left ${
                selectedTier === 'free'
                  ? 'border-primary bg-primary/10 shadow-lg'
                  : 'border-border hover:border-primary/50 bg-card'
              }`}
            >
              <div className="flex items-start justify-between mb-3">
                <div>
                  <h3 className="font-semibold text-lg">Free</h3>
                  <div className="text-2xl font-bold mt-1">$0<span className="text-sm text-muted-foreground">/mo</span></div>
                </div>
                {selectedTier === 'free' && (
                  <div className="w-6 h-6 rounded-full bg-primary flex items-center justify-center">
                    <Check className="w-4 h-4 text-white" />
                  </div>
                )}
              </div>
              <ul className="space-y-2 text-sm">
                <li className="flex items-start gap-2">
                  <Check className="w-4 h-4 text-green-600 flex-shrink-0 mt-0.5" />
                  <span>1 project</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="w-4 h-4 text-green-600 flex-shrink-0 mt-0.5" />
                  <span>3 team members</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="w-4 h-4 text-green-600 flex-shrink-0 mt-0.5" />
                  <span>Basic production tools</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="w-4 h-4 text-green-600 flex-shrink-0 mt-0.5" />
                  <span>1 GB storage links</span>
                </li>
              </ul>
            </button>

            {/* Starter Tier */}
            <button
              type="button"
              onClick={() => setSelectedTier('starter')}
              className={`w-full p-6 rounded-lg border-2 transition-all text-left ${
                selectedTier === 'starter'
                  ? 'border-primary bg-primary/10 shadow-lg'
                  : 'border-border hover:border-primary/50 bg-card'
              }`}
            >
              <div className="flex items-start justify-between mb-3">
                <div>
                  <h3 className="font-semibold text-lg">Starter</h3>
                  <div className="text-2xl font-bold mt-1">$29<span className="text-sm text-muted-foreground">/mo</span></div>
                </div>
                {selectedTier === 'starter' && (
                  <div className="w-6 h-6 rounded-full bg-primary flex items-center justify-center">
                    <Check className="w-4 h-4 text-white" />
                  </div>
                )}
              </div>
              <ul className="space-y-2 text-sm">
                <li className="flex items-start gap-2">
                  <Check className="w-4 h-4 text-green-600 flex-shrink-0 mt-0.5" />
                  <span>5 projects</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="w-4 h-4 text-green-600 flex-shrink-0 mt-0.5" />
                  <span>10 team members</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="w-4 h-4 text-green-600 flex-shrink-0 mt-0.5" />
                  <span>All basic tools + Client portal</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="w-4 h-4 text-green-600 flex-shrink-0 mt-0.5" />
                  <span>10 GB storage links</span>
                </li>
              </ul>
            </button>

            {/* Professional Tier */}
            <button
              type="button"
              onClick={() => setSelectedTier('professional')}
              className={`w-full p-6 rounded-lg border-2 transition-all text-left relative ${
                selectedTier === 'professional'
                  ? 'border-primary bg-primary/10 shadow-lg'
                  : 'border-border hover:border-primary/50 bg-card'
              }`}
            >
              <div className="absolute top-3 right-3 text-xs px-2 py-1 rounded-full bg-purple-500 text-white font-semibold">
                POPULAR
              </div>
              <div className="flex items-start justify-between mb-3">
                <div>
                  <h3 className="font-semibold text-lg">Professional</h3>
                  <div className="text-2xl font-bold mt-1">$99<span className="text-sm text-muted-foreground">/mo</span></div>
                </div>
                {selectedTier === 'professional' && (
                  <div className="w-6 h-6 rounded-full bg-primary flex items-center justify-center">
                    <Check className="w-4 h-4 text-white" />
                  </div>
                )}
              </div>
              <ul className="space-y-2 text-sm">
                <li className="flex items-start gap-2">
                  <Check className="w-4 h-4 text-green-600 flex-shrink-0 mt-0.5" />
                  <span>Unlimited projects</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="w-4 h-4 text-green-600 flex-shrink-0 mt-0.5" />
                  <span>Unlimited team members</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="w-4 h-4 text-green-600 flex-shrink-0 mt-0.5" />
                  <span>All advanced tools + Integrations</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="w-4 h-4 text-green-600 flex-shrink-0 mt-0.5" />
                  <span>Unlimited storage links + Priority support</span>
                </li>
              </ul>
            </button>

            {/* Enterprise Tier */}
            <button
              type="button"
              onClick={() => setSelectedTier('enterprise')}
              className={`w-full p-6 rounded-lg border-2 transition-all text-left ${
                selectedTier === 'enterprise'
                  ? 'border-primary bg-primary/10 shadow-lg'
                  : 'border-border hover:border-primary/50 bg-card'
              }`}
            >
              <div className="flex items-start justify-between mb-3">
                <div>
                  <h3 className="font-semibold text-lg">Enterprise</h3>
                  <div className="text-2xl font-bold mt-1">Custom</div>
                </div>
                {selectedTier === 'enterprise' && (
                  <div className="w-6 h-6 rounded-full bg-primary flex items-center justify-center">
                    <Check className="w-4 h-4 text-white" />
                  </div>
                )}
              </div>
              <ul className="space-y-2 text-sm">
                <li className="flex items-start gap-2">
                  <Check className="w-4 h-4 text-green-600 flex-shrink-0 mt-0.5" />
                  <span>Everything in Professional</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="w-4 h-4 text-green-600 flex-shrink-0 mt-0.5" />
                  <span>Real-time collaboration</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="w-4 h-4 text-green-600 flex-shrink-0 mt-0.5" />
                  <span>Custom integrations + API access</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="w-4 h-4 text-green-600 flex-shrink-0 mt-0.5" />
                  <span>Dedicated support + SLA</span>
                </li>
              </ul>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}