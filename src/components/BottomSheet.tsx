import { AnimatePresence, motion, useDragControls } from 'framer-motion';
import { createPortal } from 'react-dom';
import { useEffect, useState, type ReactNode } from 'react';
import { overlayRoot } from '../lib/frame';

interface Props {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  title?: ReactNode;
  /** CSS height of the sheet, e.g. '70%' */
  height?: string;
  dark?: boolean;
  /** Hide the drag handle header (for custom headers that call startDrag themselves). */
  bare?: boolean;
  className?: string;
}

/** iOS-style bottom sheet. Drag the handle down (or flick) to dismiss. Renders inside the phone screen. */
export function BottomSheet({ open, onClose, children, title, height = '72%', dark, bare, className = '' }: Props) {
  const controls = useDragControls();
  const [root, setRoot] = useState<HTMLElement | null>(null);
  useEffect(() => setRoot(overlayRoot()), []);
  if (!root) return null;
  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="pointer-events-auto absolute inset-0 z-10" key="sheet">
          <motion.div
            className="absolute inset-0 bg-black/45"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            className={`absolute inset-x-0 bottom-0 flex flex-col overflow-hidden rounded-t-[14px] ${dark ? 'bg-[#1c1c1e] text-white' : 'bg-white text-black'} ${className}`}
            style={{ height, paddingBottom: 'var(--sab)' }}
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 34, stiffness: 340 }}
            drag="y"
            dragListener={false}
            dragControls={controls}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0.04, bottom: 1 }}
            onDragEnd={(_, info) => {
              if (info.offset.y > 110 || info.velocity.y > 600) onClose();
            }}
          >
            {!bare && (
              <div className="shrink-0 touch-none select-none pb-2 pt-2" onPointerDown={(e) => controls.start(e)}>
                <div className={`mx-auto h-[5px] w-9 rounded-full ${dark ? 'bg-white/30' : 'bg-black/20'}`} />
                {title && <div className="mt-3 text-center text-[16px] font-semibold">{title}</div>}
              </div>
            )}
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">{children}</div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    root,
  );
}
