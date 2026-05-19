export interface ClientReviewItem {
  id: string;
  projectId: string;
  deliverableId: string;
  deliverableName: string;
  projectName: string;
  versionName: string;
  shareToken: string;
  shareLinkId?: string;
  clientName: string;
  clientEmail: string;
  reviewDeadline: string;
  reviewScope: string;
  status: 'pending' | 'approved' | 'changes-requested';
  reviewRound: string;
  allowedActions: string[];
  checklist: string[];
  deliveryNotes: string[];
}

export const clientReviewItems: ClientReviewItem[] = [
  {
    id: 'client-review-night-runner-v5',
    projectId: 'project-2',
    deliverableId: 'del-5',
    deliverableName: 'Theatrical Cut',
    projectName: 'Night Runner',
    versionName: 'Theatrical Cut v5',
    shareToken: 'demo-token-123',
    shareLinkId: 'share-night-runner-v5',
    clientName: 'Emma Wilson',
    clientEmail: 'client@studio.com',
    reviewDeadline: 'Friday, 22 May 2026',
    reviewScope: 'Client review of the theatrical cut before final colour lock and delivery packaging.',
    status: 'pending',
    reviewRound: 'Client Review Round 3',
    allowedActions: ['Play preview', 'Add timecoded comments', 'Request changes', 'Approve version', 'Download review copy'],
    checklist: [
      'Confirm story and pacing are approved for theatrical delivery.',
      'Check that requested title-card changes were applied.',
      'Review final act transition notes before approval.',
      'Approve or request changes with clear timecoded comments.',
    ],
    deliveryNotes: [
      'This portal is for external review only; internal production tasks are hidden.',
      'Approval does not expose internal project settings, schedules, or team management.',
      'Download is tracked as a review action in the mock portal state.',
    ],
  },
  {
    id: 'client-review-dark-waters-episode',
    projectId: 'project-1',
    deliverableId: 'del-2',
    deliverableName: 'S1E02: Beneath the Surface',
    projectName: 'Dark Waters',
    versionName: 'Episode 2 Client Cut v3',
    shareToken: 'demo-token-dark-waters-ep2',
    shareLinkId: 'share-dark-waters-ep2',
    clientName: 'Ava Moore',
    clientEmail: 'ava.client@postflow.demo',
    reviewDeadline: 'Wednesday, 27 May 2026',
    reviewScope: 'External stakeholder review for episode-level changes before audio mix handoff.',
    status: 'pending',
    reviewRound: 'Stakeholder Review Round 2',
    allowedActions: ['Play preview', 'Add timecoded comments', 'Request changes', 'Approve version'],
    checklist: [
      'Check that stakeholder feedback from round 1 was applied.',
      'Review the revised cold open and closing beat.',
      'Add timecoded notes for anything blocking approval.',
    ],
    deliveryNotes: [
      'This is a focused review portal, not the full project workspace.',
      'Only client-safe review actions are available here.',
    ],
  },
];

export function getClientReviewForEmail(email?: string | null): ClientReviewItem {
  if (!email) return clientReviewItems[0];
  const normalized = email.toLowerCase();
  return clientReviewItems.find(item => item.clientEmail.toLowerCase() === normalized) ?? clientReviewItems[0];
}
