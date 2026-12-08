import { useState } from "react";
import { Check, Link2, MessageCircle, Share2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

/** Share a page via the device share sheet, WhatsApp or a copied link. */
export function ShareButtons({ title, text, path }: { title: string; text: string; path: string }) {
  const [copied, setCopied] = useState(false);
  const url = () => new URL(path, window.location.origin).toString();

  async function nativeShare() {
    if (!navigator.share) {
      await copy();
      return;
    }
    try {
      await navigator.share({ title, text, url: url() });
    } catch {
      // The visitor closed the share sheet.
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(url());
      setCopied(true);
      toast.success("Link copied");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Couldn't copy the link", { description: url() });
    }
  }

  function whatsapp() {
    const message = encodeURIComponent(`${text} ${url()}`);
    window.open(`https://wa.me/?text=${message}`, "_blank", "noopener,noreferrer");
  }

  return (
    <div className="flex flex-wrap gap-2">
      <Button type="button" variant="outline" size="sm" onClick={() => void nativeShare()}>
        <Share2 /> Share
      </Button>
      <Button type="button" variant="outline" size="sm" onClick={whatsapp}>
        <MessageCircle /> WhatsApp
      </Button>
      <Button type="button" variant="outline" size="sm" onClick={() => void copy()}>
        {copied ? <Check /> : <Link2 />} {copied ? "Copied" : "Copy link"}
      </Button>
    </div>
  );
}
