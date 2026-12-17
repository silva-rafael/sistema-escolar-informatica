import { ExternalLink, FileText, X } from 'lucide-react';
import { getDrivePreviewInfo } from '../utils/integrations';

interface DrivePreviewModalProps {
  title: string;
  modulo?: string;
  driveUrl: string;
  onClose: () => void;
}

export function DrivePreviewModal({
  title,
  modulo,
  driveUrl,
  onClose,
}: DrivePreviewModalProps) {
  const preview = getDrivePreviewInfo(driveUrl);

  return (
    <div
      role="dialog"
      aria-label={`Visualizar material: ${title}`}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-[#0A1D37]/50 backdrop-blur-[1px]"
    >
      <div className="bg-white border border-[#E2E8F0] rounded-xl w-full max-w-4xl h-[82vh] flex flex-col overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E2E8F0] flex items-center justify-between gap-4">
          <div className="min-w-0">
            {modulo ? (
              <p className="text-xs text-[#9B7E32] font-medium truncate">{modulo}</p>
            ) : null}
            <h3 className="font-serif text-lg font-semibold text-[#0A1D37] truncate">
              {title}
            </h3>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <a
              href={preview.externalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-3.5 py-2 bg-[#0A1D37] text-white text-xs font-semibold rounded-lg hover:bg-[#132C4E] transition-colors whitespace-nowrap"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Abrir no Google Drive</span>
            </a>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar visualização"
              className="p-2 text-[#475569] hover:text-[#0A1D37] hover:bg-[#F8FAFC] rounded-lg cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 bg-[#F8FAFC] relative">
          {preview.canEmbed ? (
            <iframe
              src={preview.embedUrl}
              title={title}
              className="w-full h-full border-0"
              allow="autoplay"
            />
          ) : (
            <div className="h-full flex flex-col items-center justify-center p-8 text-center">
              <FileText className="w-10 h-10 text-[#9B7E32] mb-3" />
              <p className="font-serif text-xl font-semibold text-[#0A1D37] mb-2">
                Pré-visualização externa
              </p>
              <p className="text-sm text-[#475569] max-w-md mb-6">
                Este link do Google Drive não suporta visualização embutida direta.
                Clique abaixo para abri-lo com segurança em uma nova aba.
              </p>
              <a
                href={preview.externalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#0A1D37] text-white text-sm font-semibold rounded-lg hover:bg-[#132C4E]"
              >
                <ExternalLink className="w-4 h-4" />
                <span>Abrir Arquivo no Drive</span>
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
