import { ClientReviewPortal } from '../components/client/ClientReviewPortal';
import { useAuth } from '../contexts/AuthContext';
import { getClientReviewForEmail } from '../lib/clientReviewMockData';

export function ClientReviewPage() {
  const { user } = useAuth();
  const review = getClientReviewForEmail(user?.email);

  return (
    <ClientReviewPortal
      reviewId={review.id}
      projectId={review.projectId}
      deliverableId={review.deliverableId}
      deliverableName={review.deliverableName}
      projectName={review.projectName}
      versionName={review.versionName}
      shareToken={review.shareToken}
      shareLinkId={review.shareLinkId}
      clientName={review.clientName}
      clientEmail={review.clientEmail}
      reviewDeadline={review.reviewDeadline}
      reviewScope={review.reviewScope}
      reviewRound={review.reviewRound}
      allowedActions={review.allowedActions}
      reviewChecklist={review.checklist}
      deliveryNotes={review.deliveryNotes}
    />
  );
}
