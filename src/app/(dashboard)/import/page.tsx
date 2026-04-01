"use client";

import { useState } from "react";
import { Upload, Download, FileSpreadsheet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface ImportResult {
  imported: number;
  skipped: number;
  errors: string[];
  total: number;
}

export default function ImportExportPage() {
  const [importing, setImporting] = useState(false);
  const [result, setResult] = useState<ImportResult | null>(null);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setImporting(true);
    setResult(null);

    const text = await file.text();
    const lines = text.trim().split("\n");
    const headers = lines[0].split(",").map((h) => h.trim().replace(/"/g, ""));

    const domains = lines.slice(1).map((line) => {
      const values = line.split(",").map((v) => v.trim().replace(/"/g, ""));
      const row: Record<string, string> = {};
      headers.forEach((h, i) => { row[h] = values[i] || ""; });
      return row;
    });

    const res = await fetch("/api/import", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ domains }),
    });

    if (res.ok) setResult(await res.json());
    setImporting(false);
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <h1 className="text-3xl font-bold flex items-center gap-2">
        <FileSpreadsheet className="h-8 w-8 text-primary" /> Import & Export
      </h1>

      {/* Import */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Upload className="h-5 w-5" /> Import Domains
          </CardTitle>
          <CardDescription>
            Upload a CSV file with your domain portfolio. Supported columns: Domain Name, Registrar,
            Purchase Price, Purchase Date, Renewal Date, Renewal Cost, Status, Notes
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="border-2 border-dashed rounded-lg p-8 text-center">
            <input
              type="file"
              accept=".csv"
              onChange={handleFileUpload}
              className="hidden"
              id="csv-upload"
              disabled={importing}
            />
            <label htmlFor="csv-upload" className="cursor-pointer">
              <Upload className="h-8 w-8 mx-auto text-muted-foreground mb-2" />
              <p className="text-sm font-medium">
                {importing ? "Importing..." : "Click to upload CSV file"}
              </p>
              <p className="text-xs text-muted-foreground mt-1">Max 1,000 domains per import</p>
            </label>
          </div>

          {result && (
            <div className="space-y-2 p-4 rounded-lg bg-muted/50">
              <div className="flex gap-4">
                <Badge variant="success">{result.imported} imported</Badge>
                <Badge variant="secondary">{result.skipped} skipped</Badge>
                {result.errors.length > 0 && (
                  <Badge variant="destructive">{result.errors.length} errors</Badge>
                )}
              </div>
              {result.errors.length > 0 && (
                <div className="text-xs text-destructive mt-2">
                  {result.errors.map((e, i) => <p key={i}>{e}</p>)}
                </div>
              )}
            </div>
          )}

          <div className="text-xs text-muted-foreground">
            <p className="font-medium mb-1">CSV Format Example:</p>
            <pre className="bg-muted p-2 rounded text-xs overflow-x-auto">
{`Domain Name,Registrar,Purchase Price,Purchase Date,Renewal Date,Status
example.com,GoDaddy,10.99,2024-01-15,2025-01-15,ACTIVE
toronto.ca,CIRA,15.00,2023-06-01,2024-06-01,ACTIVE`}
            </pre>
          </div>
        </CardContent>
      </Card>

      {/* Export */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Download className="h-5 w-5" /> Export Data
          </CardTitle>
          <CardDescription>Download your data as CSV files</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 md:grid-cols-3">
            <Button variant="outline" className="justify-start" asChild>
              <a href="/api/export?type=portfolio" download>
                <FileSpreadsheet className="mr-2 h-4 w-4" /> Portfolio CSV
              </a>
            </Button>
            <Button variant="outline" className="justify-start" asChild>
              <a href="/api/export?type=transactions" download>
                <FileSpreadsheet className="mr-2 h-4 w-4" /> Transactions CSV
              </a>
            </Button>
            <Button variant="outline" className="justify-start" asChild>
              <a href={`/api/export?type=tax&year=${new Date().getFullYear()}`} download>
                <FileSpreadsheet className="mr-2 h-4 w-4" /> Tax Report {new Date().getFullYear()}
              </a>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
