import { DataExporter } from "./DataExporter";
import { writeFileSync, mkdirSync } from "fs";
import { dirname } from "path";

export class CsvExporter extends DataExporter {
  constructor(private outputPath = "dist/users.csv") {
    super();
  }

  protected render(): string {
    const rows: Array<Array<string | number>> = [
      ["id", "name", "email", "phone"],
      ...this.data.map(({ id, name, email, phone }) => [
        id,
        name,
        email,
        phone,
      ]),
    ];

    return rows
      .map((row) => row.map((value) => this.escape(value)).join(","))
      .join("\r\n") + "\r\n";
  }

  protected save(): void {
    mkdirSync(dirname(this.outputPath), { recursive: true });
    writeFileSync(this.outputPath, this.result, "utf8");
  }

  private escape(value: string | number): string {
    const text = String(value);

    if (/[",\r\n]/.test(text)) {
      return `"${text.replace(/"/g, '""')}"`;
    }

    return text;
  }
}
