const IMAGES = ".jpg,.jpeg,.png,.webp";

const tool = (id, label, hint, category, icon, accept, extra = {}) => ({
  id, label, hint, category, icon, accept,
  multiple: false, field: "file", options: [], ...extra,
});
const text = (name, label, placeholder = "") => ({ name, type: "text", label, placeholder, default: "" });
const password = { name: "password", type: "password", label: "Password", placeholder: "At least 4 characters", default: "" };

// Keep tools grouped by category: the menu and filter pills follow this order.
export const TOOLS = [
  // Organize PDF
  tool("merge-pdf", "Merge PDF", "Combine several PDFs into one, in the order you add them.", "Organize PDF", "pages", ".pdf", { multiple: true, field: "files" }),
  tool("split-pdf", "Split PDF", "Split a PDF by page range, or into one file per page.", "Organize PDF", "split", ".pdf", {
    options: [text("ranges", "Page ranges", "Empty = one file per page. Or enter 1-3,4-6")],
  }),
  tool("extract-pages", "Extract pages", "Keep only the pages you choose as a new PDF.", "Organize PDF", "file", ".pdf", {
    options: [text("pages", "Pages to keep", "e.g. 1-3,5")],
  }),
  tool("remove-pages", "Remove pages", "Delete the pages you don't need from a PDF.", "Organize PDF", "file", ".pdf", {
    options: [text("pages", "Pages to remove", "e.g. 2,4-6")],
  }),
  tool("rotate-pdf", "Rotate PDF", "Rotate every page, or only the ones you pick.", "Organize PDF", "rotate", ".pdf", {
    options: [
      { name: "angle", type: "select", label: "Rotate by (degrees)", choices: ["90", "180", "270"], default: "90" },
      text("pages", "Pages (optional)", "Empty = all pages"),
    ],
  }),

  // Optimize
  tool("compress-pdf", "Compress PDF", "Reduce PDF file size while keeping it readable.", "Optimize", "compress", ".pdf"),

  // Convert to PDF
  tool("images-to-pdf", "Images to PDF", "Combine JPG, PNG and WEBP images into one PDF.", "Convert to PDF", "pages", IMAGES, { multiple: true, field: "files" }),
  tool("word-to-pdf", "Word to PDF", "Convert DOC and DOCX documents to PDF.", "Convert to PDF", "file", ".doc,.docx"),
  tool("excel-to-pdf", "Excel to PDF", "Convert XLS and XLSX spreadsheets to PDF.", "Convert to PDF", "file", ".xls,.xlsx"),
  tool("powerpoint-to-pdf", "PowerPoint to PDF", "Convert PPT and PPTX slideshows to PDF.", "Convert to PDF", "file", ".ppt,.pptx"),

  // Convert from PDF
  tool("pdf-to-images", "PDF to Images", "Get every page as an image. Multi-page files download as a ZIP.", "Convert from PDF", "image", ".pdf"),
  tool("pdf-to-word", "PDF to Word", "Turn a PDF into an editable Word document.", "Convert from PDF", "convert", ".pdf"),
  tool("pdf-to-excel", "PDF to Excel", "Pull the tables in a PDF into an Excel workbook.", "Convert from PDF", "convert", ".pdf"),
  tool("pdf-to-powerpoint", "PDF to PowerPoint", "Turn each PDF page into a PowerPoint slide.", "Convert from PDF", "convert", ".pdf"),

  // Edit PDF
  tool("add-page-numbers", "Add page numbers", "Number every page at the bottom of the PDF.", "Edit PDF", "edit", ".pdf", {
    options: [{ name: "position", type: "select", label: "Position", choices: ["left", "center", "right"], default: "center" }],
  }),
  tool("add-watermark", "Add watermark", "Stamp text diagonally across every page.", "Edit PDF", "edit", ".pdf", {
    options: [
      text("text", "Watermark text", "e.g. CONFIDENTIAL"),
      { name: "opacity", type: "range", label: "Opacity (%)", min: 10, max: 80, default: 30 },
    ],
  }),

  // Security
  tool("protect-pdf", "Protect PDF", "Lock a PDF with a password.", "Security", "lock", ".pdf", { options: [password] }),
  tool("unlock-pdf", "Unlock PDF", "Remove the password from a PDF you know the password for.", "Security", "unlock", ".pdf", { options: [password] }),

  // Image tools
  tool("compress-image", "Compress Image", "Shrink JPG, PNG and WEBP files while keeping them sharp.", "Image tools", "image", IMAGES, {
    options: [{ name: "quality", type: "range", label: "Quality", min: 1, max: 100, default: 70 }],
  }),
  tool("convert-image", "Convert Image", "Switch an image between JPG, PNG and WEBP.", "Image tools", "convert", IMAGES, {
    options: [{ name: "target_format", type: "select", label: "Convert to", choices: ["jpg", "png", "webp"], default: "png" }],
  }),
  tool("resize-image", "Resize Image", "Make an image smaller by a percentage.", "Image tools", "image", IMAGES, {
    options: [{ name: "scale", type: "range", label: "Scale (%)", min: 10, max: 100, default: 50 }],
  }),
];