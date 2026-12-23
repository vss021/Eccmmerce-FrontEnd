import { useRef, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "react-toastify";
import { FiAlertTriangle, FiCheckCircle, FiDownload, FiFileText, FiUpload } from "react-icons/fi";
import { downloadFile, errMsg } from "../../api/base.js";
import { useImportSellerProductsMutation } from "../../api/seller.js";
import { Button, Card, Field, PageHeader, Table, Textarea } from "../../components/ui/index.jsx";

const MAX_CHARS = 1_000_000;
const COLUMNS = [
  ["name", true, "Product name. Rows with the same name become variants of one product."],
  ["description", true, "At least 20 characters (shorter text is padded)."],
  ["brand", false, "Brand name."],
  ["categorySlug", true, "Category slug, e.g. men-clothing (see the category URL on the store)."],
  ["sku", true, "Unique per variant."],
  ["price", true, "Selling price in rupees, GST inclusive (e.g. 499)."],
  ["mrp", false, "MRP in rupees. Defaults to the price."],
  ["stock", true, "Units available."],
  ["size", false, "Variant size."],
  ["color", false, "Variant colour."],
  ["taxRate", false, "GST % — 0, 3, 5, 12, 18 or 28 (default 18)."],
  ["hsnCode", false, "4–8 digit HSN code."],
  ["imageUrl", false, "https:// URL of the cover image."],
  ["tags", false, "Comma-separated, wrap in quotes: \"tshirt,cotton\"."],
];

const schema = z.object({
  csv: z
    .string()
    .trim()
    .min(10, "Paste your CSV or choose a file")
    .max(MAX_CHARS, "File is too large (max ~1 MB). Split it into smaller files.")
    .refine((v) => /(^|,)\s*"?name"?\s*(,|$)/m.test(v.split(/\r?\n/)[0] || ""), "The first row must be the header row (name,description,…)"),
});

async function download(path, filename) {
  try {
    await downloadFile(path, filename);
  } catch (e) {
    toast.error(errMsg(e, e.message));
  }
}

export default function Import() {
  const [importCsv, { isLoading }] = useImportSellerProductsMutation();
  const [result, setResult] = useState(null);
  const [fileName, setFileName] = useState("");
  const [exporting, setExporting] = useState(false);
  const fileRef = useRef(null);
  const {
    register,
    control,
    handleSubmit,
    setValue,
    reset,
    formState: { errors },
  } = useForm({ resolver: zodResolver(schema), defaultValues: { csv: "" } });
  const csv = useWatch({ control, name: "csv" });
  const rowCount = Math.max(0, (csv || "").split(/\r?\n/).filter((l) => l.trim()).length - 1);

  const onFile = (file) => {
    if (!file) return;
    if (!/\.csv$/i.test(file.name) && file.type !== "text/csv") {
      toast.error("Choose a .csv file");
      return;
    }
    if (file.size > MAX_CHARS) {
      toast.error("File is too large (max ~1 MB). Split it into smaller files.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setValue("csv", String(reader.result || "").replace(new RegExp(`^${String.fromCharCode(0xfeff)}`), ""), { shouldValidate: true, shouldDirty: true });
      setFileName(file.name);
      setResult(null);
    };
    reader.onerror = () => toast.error("Couldn't read that file");
    reader.readAsText(file);
  };

  const onSubmit = handleSubmit(async ({ csv: text }) => {
    try {
      const res = await importCsv({ csv: text }).unwrap();
      setResult(res.data);
      if (res.data.created) toast.success(res.message || `${res.data.created} product(s) imported`);
      else toast.warn("No products were imported — see the errors below");
      if (!res.data.errors?.length) {
        reset({ csv: "" });
        setFileName("");
        if (fileRef.current) fileRef.current.value = "";
      }
    } catch (e) {
      toast.error(errMsg(e));
    }
  });

  const exportCatalog = async () => {
    setExporting(true);
    await download("/seller/products-export.csv", "catalog.csv");
    setExporting(false);
  };

  return (
    <div>
      <PageHeader
        title="Bulk import"
        description="Add many products at once from a spreadsheet. Imported products are saved as drafts for you to review and submit."
        actions={
          <Button variant="outline" onClick={exportCatalog} loading={exporting}>
            <FiDownload className="h-4 w-4" aria-hidden /> Export my catalogue
          </Button>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <ol className="mb-5 grid gap-3 text-sm text-gray-700 sm:grid-cols-3">
              {["Download the template", "Fill one row per variant", "Upload and review drafts"].map((s, i) => (
                <li key={s} className="flex items-center gap-2">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-green-100 text-xs font-semibold text-green-800" aria-hidden>
                    {i + 1}
                  </span>
                  {s}
                </li>
              ))}
            </ol>
            <form onSubmit={onSubmit} noValidate className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <Button variant="outline" onClick={() => download("/seller/products-template.csv", "products-template.csv")}>
                  <FiFileText className="h-4 w-4" aria-hidden /> Download template
                </Button>
                <label className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 text-sm font-medium text-gray-800 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-green-600 hover:bg-gray-50">
                  <FiUpload className="h-4 w-4" aria-hidden /> Choose .csv file
                  <input ref={fileRef} type="file" accept=".csv,text/csv" className="sr-only" onChange={(e) => onFile(e.target.files?.[0])} />
                </label>
                {fileName && <span className="truncate text-sm text-gray-500">{fileName}</span>}
              </div>
              <Field label="CSV content" error={errors.csv?.message} hint={rowCount ? `${rowCount} data row${rowCount === 1 ? "" : "s"} · rows with the same name become one product` : "Paste from a spreadsheet saved as CSV, or choose a file above"}>
                {(a) => <Textarea {...a} rows={12} spellCheck={false} className="font-mono text-xs" placeholder="name,description,brand,categorySlug,sku,price,mrp,stock,size,color,taxRate,hsnCode,imageUrl,tags" {...register("csv")} />}
              </Field>
              <div className="flex justify-end">
                <Button type="submit" loading={isLoading} disabled={isLoading || !csv?.trim()}>
                  <FiUpload className="h-4 w-4" aria-hidden /> Import products
                </Button>
              </div>
            </form>
          </Card>

          {result && (
            <Card aria-live="polite">
              <div className="flex flex-wrap items-center gap-3">
                {result.created > 0 ? <FiCheckCircle className="h-6 w-6 text-green-600" aria-hidden /> : <FiAlertTriangle className="h-6 w-6 text-amber-600" aria-hidden />}
                <div className="flex-1">
                  <h2 className="font-semibold text-gray-900">
                    {result.created} product{result.created === 1 ? "" : "s"} imported as drafts
                  </h2>
                  {result.errors?.length > 0 && (
                    <p className="text-sm text-gray-600">
                      {result.errors.length} row{result.errors.length === 1 ? "" : "s"} couldn't be imported. Fix them and import just those rows again.
                    </p>
                  )}
                </div>
                {result.created > 0 && (
                  <Button size="sm" to="/seller/products?status=draft">
                    Review drafts
                  </Button>
                )}
              </div>
              {result.errors?.length > 0 && (
                <div className="mt-4">
                  <Table
                    rowKey="key"
                    rows={result.errors.map((e, i) => ({ ...e, key: i }))}
                    columns={[
                      { key: "where", header: "Row / product", className: "whitespace-nowrap", render: (e) => (e.line ? `Line ${e.line}` : e.product || "—") },
                      { key: "message", header: "Problem", render: (e) => <span className="text-red-700">{e.message}</span> },
                    ]}
                  />
                </div>
              )}
            </Card>
          )}
        </div>

        <Card className="h-fit">
          <h2 className="text-base font-semibold text-gray-900">Columns</h2>
          <p className="mt-1 text-sm text-gray-500">The first row must contain these headers. Required columns are marked.</p>
          <dl className="mt-4 space-y-3 text-sm">
            {COLUMNS.map(([name, req, desc]) => (
              <div key={name}>
                <dt className="font-mono text-xs font-semibold text-gray-900">
                  {name} {req && <span className="font-sans font-normal text-red-600">required</span>}
                </dt>
                <dd className="text-gray-600">{desc}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-4 rounded-lg bg-gray-50 p-3 text-xs text-gray-600">
            Tip: export your catalogue, edit it in a spreadsheet and import it as new drafts — the import always creates new products, it doesn't update existing ones.
          </p>
        </Card>
      </div>
    </div>
  );
}
