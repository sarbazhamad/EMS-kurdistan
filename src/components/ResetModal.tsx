import React from 'react';
import { RotateCcw, Trash2, X } from 'lucide-react';

interface ResetModalProps {
  open: boolean;
  onClose: () => void;
  onRestoreSample: () => void;
  onClearAll: () => void;
}

export const ResetModal: React.FC<ResetModalProps> = ({
  open,
  onClose,
  onRestoreSample,
  onClearAll,
}) => {
  if (!open) return null;

  return (
    <div
      className="no-print fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white border border-slate-200 rounded-lg shadow-xl w-full max-w-md overflow-hidden"
      >
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <h3 className="font-formal text-base font-bold text-[#0F2447]">
            ڕێکخستنەوەی داتاکان
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-slate-500 hover:text-slate-800 rounded"
            aria-label="داخستن"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <p className="text-sm text-slate-600 leading-relaxed">
            دەتوانیت داتاکان بگەڕێنیتەوە سەر داتای نموونەیی سەرەتایی بۆ تاقیکردنەوە، یان هەموو ناوەکان و خشتەکە بسڕیتەوە بۆ دەستپێکردن لە سفرەوە.
          </p>

          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => {
                onRestoreSample();
                onClose();
              }}
              className="w-full flex items-center justify-between gap-3 px-4 py-3 text-right border border-slate-200 hover:border-[#0F2447] hover:bg-slate-50 rounded-md transition-colors"
            >
              <div>
                <div className="text-sm font-semibold text-[#0F2447]">
                  گەڕاندنەوەی داتای نموونەیی
                </div>
                <div className="text-xs text-slate-500 mt-0.5">
                  ١٨ مامۆستا، ٦ هۆڵ و ٦ ڕۆژی تاقیکردنەوە لەگەڵ خشتەی ئامادە
                </div>
              </div>
              <RotateCcw className="w-4 h-4 text-[#0F2447] shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => {
                onClearAll();
                onClose();
              }}
              className="w-full flex items-center justify-between gap-3 px-4 py-3 text-right border border-red-200 hover:border-red-400 hover:bg-red-50/70 rounded-md transition-colors"
            >
              <div>
                <div className="text-sm font-semibold text-red-700">
                  سڕینەوەی تەواوی داتاکان
                </div>
                <div className="text-xs text-red-700/80 mt-0.5">
                  هەموو لیستی مامۆستایان و خشتەی پاشەکەوتکراو دەسڕدرێتەوە
                </div>
              </div>
              <Trash2 className="w-4 h-4 text-red-700 shrink-0" />
            </button>
          </div>
        </div>

        <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 text-xs font-medium text-slate-700 hover:text-slate-900 rounded"
          >
            پاشگەزبوونەوە
          </button>
        </div>
      </div>
    </div>
  );
};
