/** Asks before something that can't be undone. */

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export interface Confirmation {
  title: string;
  /** What is lost. */
  description: string;
  action: string;
  onConfirm: () => void;
}

export function ConfirmDialog({ ask, onClose }: { ask: Confirmation | null; onClose: () => void }) {
  return (
    <Dialog open={ask !== null} onOpenChange={(open) => !open && onClose()}>
      {ask && (
        <DialogContent showCloseButton={false}>
          <DialogHeader>
            <DialogTitle className="leading-snug break-words">{ask.title}</DialogTitle>
            <DialogDescription>{ask.description}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                onClose();
                ask.onConfirm();
              }}
            >
              {ask.action}
            </Button>
          </DialogFooter>
        </DialogContent>
      )}
    </Dialog>
  );
}
