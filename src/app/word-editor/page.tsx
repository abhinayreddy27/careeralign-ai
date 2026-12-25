"use client";

import * as React from "react";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Underline from "@tiptap/extension-underline";
import Link from "@tiptap/extension-link";
import TextAlign from "@tiptap/extension-text-align";
import TextStyle from "@tiptap/extension-text-style";
import FontFamily from "@tiptap/extension-font-family";
import { toast } from "sonner";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  Download,
  Heading1,
  Heading2,
  Italic,
  Link2,
  List,
  ListOrdered,
  Redo2,
  Save,
  Underline as UnderlineIcon,
  Undo2,
} from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { getActiveResume, saveResume, type StoredResume } from "@/lib/store/workspace-store";
import { upsertResumeToCloud } from "@/lib/store/supabase-sync";
import { generateHtmlDocument } from "@/lib/export/text-exporters";
import { sanitizeRichTextHtml } from "@/lib/security/html-sanitize";
import { useIsHydrated } from "@/lib/hooks/use-hydrated";
import { useWorkspace } from "@/components/providers/workspace-provider";

export default function WordEditorPage() {
  const hydrated = useIsHydrated();
  const { workspaceEpoch } = useWorkspace();
  if (!hydrated) {
    return (
      <AppShell title="Word-Style Rich Text Editor">
        <div className="p-6 text-sm text-[var(--muted-foreground)]">Loading editor...</div>
      </AppShell>
    );
  }
  return <WordEditorContent key={workspaceEpoch} />;
}

function WordEditorContent() {
  const [stored, setStored] = React.useState<StoredResume>(() => getActiveResume());
  const [fontSize, setFontSize] = React.useState("14px");
  const [lineSpacing, setLineSpacing] = React.useState("1.5");
  const [findTerm, setFindTerm] = React.useState("");
  const [replaceTerm, setReplaceTerm] = React.useState("");

  const editor = useEditor({
    extensions: [
      StarterKit,
      Underline,
      TextStyle,
      FontFamily,
      Link.configure({ openOnClick: false }),
      TextAlign.configure({ types: ["heading", "paragraph"] }),
    ],
    content: stored.richTextHtml || generateHtmlDocument(stored.data),
    immediatelyRender: false,
    editorProps: {
      attributes: {
        class: "prose max-w-none focus:outline-none min-h-[780px]",
      },
    },
  });

  const handleSave = async () => {
    if (!stored || !editor) return;
    const html = sanitizeRichTextHtml(editor.getHTML());
    const updated = saveResume({
      ...stored,
      editorMode: "word",
      richTextHtml: html,
    });
    setStored(updated);
    const cloudRes = await upsertResumeToCloud(updated);
    if (!cloudRes.ok) {
      toast.error(`Cloud save failed: ${cloudRes.error}`);
      return;
    }
    toast.success("Rich-text document saved.");
  };

  const handleExportDocx = async () => {
    if (!stored || !editor) return;
    const currentHtml = editor.getHTML();
    const res = await fetch("/api/export", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        format: "docx",
        templateId: stored.templateId,
        filename: stored.title || "resume",
        data: stored.data,
        richTextHtml: currentHtml,
      }),
    });
    if (!res.ok) {
      toast.error("DOCX export failed.");
      return;
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${stored.title.replace(/\s+/g, "_")}.docx`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Exported Word (.docx) document.");
  };

  const addLink = () => {
    if (!editor) return;
    const url = window.prompt("Enter URL:");
    if (!url) return;
    editor.chain().focus().setLink({ href: url }).run();
  };

  return (
    <AppShell
      title="Word-Style Rich Text Editor"
      actions={
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleExportDocx}>
            <Download className="h-4 w-4" /> Export DOCX
          </Button>
          <Button size="sm" onClick={handleSave}>
            <Save className="h-4 w-4" /> Save Document
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        <div className="rounded-md border border-amber-300 bg-amber-50 dark:border-amber-800 dark:bg-amber-950/40 px-3 py-2 text-xs text-amber-900 dark:text-amber-200">
          Note: Rich-text edits are saved independently in Word mode. Structured schema fields
          in the Visual Builder remain preserved, and Word/LaTeX outputs may have minor formatting
          differences.
        </div>

        {/* Toolbar */}
        <div className="flex flex-wrap items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--card)] p-2">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => editor?.chain().focus().toggleBold().run()}
            aria-label="Bold"
          >
            <Bold className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => editor?.chain().focus().toggleItalic().run()}
            aria-label="Italic"
          >
            <Italic className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => editor?.chain().focus().toggleUnderline().run()}
            aria-label="Underline"
          >
            <UnderlineIcon className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => editor?.chain().focus().toggleHeading({ level: 1 }).run()}
            aria-label="Heading 1"
          >
            <Heading1 className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => editor?.chain().focus().toggleHeading({ level: 2 }).run()}
            aria-label="Heading 2"
          >
            <Heading2 className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => editor?.chain().focus().toggleBulletList().run()}
            aria-label="Bullet list"
          >
            <List className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => editor?.chain().focus().toggleOrderedList().run()}
            aria-label="Numbered list"
          >
            <ListOrdered className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" onClick={addLink} aria-label="Insert hyperlink">
            <Link2 className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => editor?.chain().focus().setTextAlign("left").run()}
            aria-label="Align left"
          >
            <AlignLeft className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => editor?.chain().focus().setTextAlign("center").run()}
            aria-label="Align center"
          >
            <AlignCenter className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => editor?.chain().focus().setTextAlign("right").run()}
            aria-label="Align right"
          >
            <AlignRight className="h-4 w-4" />
          </Button>

          <Select
            className="w-32 h-8 text-xs"
            onChange={(e) => editor?.chain().focus().setFontFamily(e.target.value).run()}
            aria-label="Font family"
          >
            <option value="Inter">Inter</option>
            <option value="Georgia">Georgia</option>
            <option value="Times New Roman">Times New Roman</option>
            <option value="Calibri">Calibri</option>
          </Select>

          <Select
            className="w-24 h-8 text-xs"
            value={fontSize}
            onChange={(e) => setFontSize(e.target.value)}
            aria-label="Font size"
          >
            <option value="12px">12px</option>
            <option value="14px">14px</option>
            <option value="16px">16px</option>
          </Select>

          <Select
            className="w-28 h-8 text-xs"
            value={lineSpacing}
            onChange={(e) => setLineSpacing(e.target.value)}
            aria-label="Paragraph spacing"
          >
            <option value="1.25">Spacing 1.25</option>
            <option value="1.5">Spacing 1.5</option>
            <option value="1.75">Spacing 1.75</option>
          </Select>

          <Button
            variant="outline"
            size="sm"
            className="h-8 text-xs"
            onClick={() => editor?.chain().focus().setHorizontalRule().run()}
          >
            Page Break
          </Button>

          <div className="ml-auto flex gap-1">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => editor?.chain().focus().undo().run()}
              aria-label="Undo"
            >
              <Undo2 className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => editor?.chain().focus().redo().run()}
              aria-label="Redo"
            >
              <Redo2 className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Find & Replace */}
        <div className="flex flex-wrap items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--card)] px-3 py-2 text-xs">
          <span className="font-medium text-[var(--muted-foreground)]">Find &amp; Replace:</span>
          <Input
            className="h-7 w-40 text-xs"
            placeholder="Find text..."
            value={findTerm}
            onChange={(e) => setFindTerm(e.target.value)}
            aria-label="Find text in rich text editor"
          />
          <Input
            className="h-7 w-40 text-xs"
            placeholder="Replace with..."
            value={replaceTerm}
            onChange={(e) => setReplaceTerm(e.target.value)}
            aria-label="Replace text in rich text editor"
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-7 text-xs"
            onClick={() => {
              if (!editor || !findTerm) return;
              const current = editor.getHTML();
              const escaped = findTerm.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
              const next = sanitizeRichTextHtml(current.replace(new RegExp(escaped, "g"), replaceTerm));
              if (next === current) {
                toast.info("No matching text found.");
                return;
              }
              editor.commands.setContent(next);
              toast.success(`Replaced occurrences of "${findTerm}".`);
            }}
          >
            Replace All
          </Button>
        </div>

        {/* Page Surface */}
        <div className="rounded-lg border border-[var(--border)] bg-slate-100 dark:bg-slate-900 p-6 overflow-x-auto">
          <div
            className="mx-auto bg-white text-slate-900 shadow-md border border-slate-200 p-10"
            style={{ width: "215.9mm", minHeight: "279.4mm", fontSize, lineHeight: lineSpacing }}
          >
            <EditorContent editor={editor} />
          </div>
        </div>
      </div>
    </AppShell>
  );
}
