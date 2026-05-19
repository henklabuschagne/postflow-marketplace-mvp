import { ReactNode } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../ui/card';

/**
 * SettingsTemplate - Consistent layout for settings/configuration pages
 * 
 * Use for: Project Settings, User Settings, Preferences
 * 
 * Features:
 * - Sectioned cards with titles and descriptions
 * - Consistent spacing
 * - Full-width layout
 */

interface SettingsSection {
  title: string;
  description?: string;
  content: ReactNode;
}

interface SettingsTemplateProps {
  sections: SettingsSection[];
}

export function SettingsTemplate({ 
  sections,
}: SettingsTemplateProps) {
  return (
    <div className="space-y-6">
      {sections.map((section, index) => (
        <Card key={index}>
          <CardHeader>
            <CardTitle>{section.title}</CardTitle>
            {section.description && (
              <CardDescription>{section.description}</CardDescription>
            )}
          </CardHeader>
          <CardContent>
            {section.content}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}