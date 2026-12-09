import { extractText } from "unpdf";

const MAX_PDF_BYTES = 10 * 1024 * 1024;

export async function POST(request: Request) {
  try {
    const form = await request.formData();
    const file = form.get("file");

    if (!(file instanceof File)) {
      return Response.json({ error: "No file uploaded." }, { status: 400 });
    }
    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      return Response.json({ error: "Only PDF files are supported." }, { status: 415 });
    }
    if (file.size > MAX_PDF_BYTES) {
      return Response.json({ error: "PDF is too large (10 MB max)." }, { status: 413 });
    }

    const { totalPages, text } = await extractText(file, { mergePages: true });
    const merged = (Array.isArray(text) ? text.join("\n") : text).trim();

    if (!merged) {
      return Response.json(
        { error: "No selectable text in this PDF. It may be a scan - try a text-based PDF." },
        { status: 422 },
      );
    }

    return Response.json({ text: merged, pages: totalPages });
  } catch {
    return Response.json({ error: "Could not read that PDF." }, { status: 422 });
  }
}
