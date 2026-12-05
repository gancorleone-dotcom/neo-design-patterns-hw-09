import { DataExporter } from "./DataExporter";
import { writeFileSync, mkdirSync } from "fs";
import { dirname } from "path";

export class XmlExporter extends DataExporter {
  constructor(private outputPath = "dist/users.xml") {
    super();
  }

  protected render(): string {
    const users = this.data.map((user) => [
      "  <user>",
      `    <id>${user.id}</id>`,
      `    <name>${this.escape(user.name)}</name>`,
      `    <email>${this.escape(user.email)}</email>`,
      `    <phone>${this.escape(user.phone)}</phone>`,
      "  </user>",
    ].join("\n"));

    return [
      '<?xml version="1.0" encoding="UTF-8"?>',
      "<users>",
      ...users,
      "</users>",
    ].join("\n");
  }

  protected afterRender(): void {
    this.result +=
      `\n<!-- Експорт згенеровано: ${new Date().toISOString()} -->\n`;
  }

  protected save(): void {
    mkdirSync(dirname(this.outputPath), { recursive: true });
    writeFileSync(this.outputPath, this.result, "utf8");
  }

  private escape(text: string): string {
    return text
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&apos;")
      .replace(/\r/g, "&#13;");
  }
}
