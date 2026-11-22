import React, { useMemo, useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { BellRing } from 'lucide-react';
import { DashboardLayout } from '../components/layout/DashboardLayout';
import { WelcomeSection } from '../components/dashboard/WelcomeSection';
import { DocumentCarousel } from '../components/dashboard/DocumentCarousel';
import { QuickActions } from '../components/dashboard/QuickActions';
import { RecentAnalyses } from '../components/dashboard/RecentAnalyses';
import { UpcomingDeadlines } from '../components/dashboard/UpcomingDeadlines';
import { createOjasAssistantAdapter } from '../services/ojasAssistantAdapter';
import { listDocuments } from '../api/client';
import { useAuth } from '../auth/AuthContext';
import {
  isNotificationSupported,
  requestNotificationPermission,
  maybeNotifyUpcomingDeadlines,
} from '../lib/deadlineNotifications';
import {
  OjasAnalysis,
  OjasAssistantAdapter,
  OjasDeadline,
  OjasDocument,
} from '../types/ojas';

export interface DashboardPageProps {
  userName?: string;
  userAvatarUrl?: string;
  activePath?: string;
  onNavigate?: (path: string) => void;
  orbImageSrc?: string;
  documents?: OjasDocument[];
  analyses?: OjasAnalysis[];
  deadlines?: OjasDeadline[];
  isLoadingDocuments?: boolean;
  assistantAdapter?: OjasAssistantAdapter;
  standalone?: boolean;
}

function formatDate(dateStr?: string | null): string {
  if (!dateStr) return 'Unknown date';
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function daysUntil(dateStr: string): number {
  const target = new Date(dateStr + (dateStr.includes('T') ? '' : 'T00:00:00'));
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

export const DashboardPage: React.FC<DashboardPageProps> = ({
  userName: propUserName,
  userAvatarUrl,
  activePath: propActivePath,
  onNavigate: propOnNavigate,
  orbImageSrc = '/orb_clean.png',
  documents: propDocs,
  analyses: propAnalyses,
  deadlines: propDeadlines,
  isLoadingDocuments: propIsLoading,
  assistantAdapter,
  standalone = false,
}) => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [rawDocs, setRawDocs] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(propIsLoading ?? !propDocs);
  const [error, setError] = useState<string | null>(null);
  const [orbOpen, setOrbOpen] = useState(false);
  const [notifyPermission, setNotifyPermission] = useState<string>(
    typeof window !== 'undefined' && isNotificationSupported()
      ? Notification.permission
      : 'unsupported'
  );

  const activePath = propActivePath || location.pathname;
  const onNavigate = propOnNavigate || ((path: string) => navigate(path));
  const userName =
    propUserName ||
    user?.name ||
    (user?.email ? user.email.split('@')[0] : 'Shubh Shrivastava');

  const adapter = useMemo(
    () => assistantAdapter ?? createOjasAssistantAdapter(),
    [assistantAdapter]
  );

  // Fetch live documents if not provided via props
  useEffect(() => {
    if (propDocs) return;

    let cancelled = false;
    setIsLoading(true);
    listDocuments()
      .then((docs: any[]) => {
        if (!cancelled) {
          setRawDocs(docs || []);
          if (typeof window !== 'undefined' && Notification?.permission === 'granted') {
            maybeNotifyUpcomingDeadlines(docs);
          }
        }
      })
      .catch((err: any) => {
        if (!cancelled) {
          setError(err?.message || 'Failed to load documents from vault.');
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [propDocs]);

  const handleEnableNotifications = async () => {
    const perm = await requestNotificationPermission();
    setNotifyPermission(perm);
    if (perm === 'granted' && rawDocs.length > 0) {
      maybeNotifyUpcomingDeadlines(rawDocs);
    }
  };

  // Map raw documents to OjasDocument[]
  const documents: OjasDocument[] = useMemo(() => {
    if (propDocs) return propDocs;
    return rawDocs.map((d: any) => {
      let status: OjasDocument['status'] = 'processed';
      if (d.status === 'resolved') {
        status = 'verified';
      } else if (d.processingState === 'failed') {
        status = 'failed';
      } else if (
        d.processingState === 'processing' ||
        d.processingState === 'pending'
      ) {
        status = 'processing';
      }
      return {
        id: d.id || d._id,
        name: d.title || 'Untitled Document',
        docType: d.type || 'Document',
        issuerOrSource: d.consequences?.issuer || undefined,
        uploadDate: formatDate(d.createdAt),
        status,
      };
    });
  }, [propDocs, rawDocs]);

  // Map raw documents to OjasAnalysis[]
  const analyses: OjasAnalysis[] = useMemo(() => {
    if (propAnalyses) return propAnalyses;
    return rawDocs
      .filter((d: any) => (d.claims && d.claims.length > 0) || d.extractedText)
      .slice(0, 6)
      .map((d: any) => {
        const preview =
          d.claims?.[0]?.statement ||
          (d.extractedText ? d.extractedText.slice(0, 140) + '...' : 'AI indexed structure & provisions.');
        let status: OjasAnalysis['status'] = 'needs_review';
        if (d.status === 'resolved') status = 'completed';
        else if (d.status === 'in-progress') status = 'in_progress';

        return {
          id: d.id || d._id,
          documentId: d.id || d._id,
          documentTitle: d.title || 'Document Analysis',
          summaryPreview: preview,
          analysisDate: formatDate(d.createdAt),
          status,
          tag: d.type || 'Legal/Official',
        };
      });
  }, [propAnalyses, rawDocs]);

  // Map raw documents to OjasDeadline[]
  const deadlines: OjasDeadline[] = useMemo(() => {
    if (propDeadlines) return propDeadlines;
    return rawDocs
      .filter((d: any) => Boolean(d.deadline))
      .sort((a: any, b: any) => new Date(a.deadline).getTime() - new Date(b.deadline).getTime())
      .map((d: any) => {
        const remaining = daysUntil(d.deadline);
        const priority: OjasDeadline['priority'] =
          remaining <= 7 ? 'high' : remaining <= 30 ? 'medium' : 'low';
        const status: OjasDeadline['status'] =
          remaining < 0
            ? 'overdue'
            : remaining <= 3
            ? 'due_soon'
            : 'upcoming';

        return {
          id: `dl-${d.id || d._id}`,
          title: `${d.type || 'Action'} Due Date`,
          relatedDocument: d.title || 'Document',
          documentId: d.id || d._id,
          dueDate: formatDate(d.deadline),
          priority,
          status,
        };
      });
  }, [propDeadlines, rawDocs]);

  const firstName = userName.split(' ')[0] || 'User';

  const content = (
    <div className="space-y-8">
      <WelcomeSection firstName={firstName} />

      {notifyPermission === 'default' && (
        <div className="flex items-center justify-between gap-4 rounded-2xl border border-indigo-100 bg-indigo-50/70 p-4 shadow-sm">
          <div className="flex items-center gap-3">
            <BellRing className="w-5 h-5 text-indigo-600 shrink-0" />
            <p className="text-xs sm:text-sm text-indigo-900">
              Enable browser deadline reminders to get proactive alerts when a document renewal or compliance date is near.
            </p>
          </div>
          <button
            type="button"
            onClick={handleEnableNotifications}
            className="shrink-0 px-3 py-1.5 rounded-lg text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700 transition"
          >
            Enable
          </button>
        </div>
      )}

      {error && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          {error}
        </div>
      )}

      <DocumentCarousel
        documents={documents}
        isLoading={isLoading}
        onOpenDocument={(doc) => onNavigate(`/documents/${doc.id}`)}
        onViewAll={() => onNavigate('/documents')}
      />

      <QuickActions
        onUpload={() => onNavigate('/upload')}
        onAskAI={() => {
          setOrbOpen(true);
          if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('open-ojas-orb'));
          }
        }}
        onAnalyze={() => onNavigate('/documents')}
        onFindDeadline={() => onNavigate('/deadlines')}
        onGeneratePlan={() => onNavigate('/action-plans')}
      />

      <RecentAnalyses
        analyses={analyses}
        onViewAnalysis={(item) => onNavigate(`/documents/${item.documentId}`)}
      />

      <UpcomingDeadlines
        deadlines={deadlines}
        onSelectDeadline={(dl) =>
          onNavigate(dl.documentId ? `/documents/${dl.documentId}` : '/deadlines')
        }
        onViewAll={() => onNavigate('/deadlines')}
      />
    </div>
  );

  if (standalone) {
    return (
      <DashboardLayout
        userName={userName}
        userAvatarUrl={userAvatarUrl}
        activePath={activePath}
        onNavigate={onNavigate}
        assistantAdapter={adapter}
        orbImageSrc={orbImageSrc}
        isOrbPanelOpen={orbOpen}
        onOrbPanelOpenChange={setOrbOpen}
      >
        {content}
      </DashboardLayout>
    );
  }

  return content;
};

export default DashboardPage;
