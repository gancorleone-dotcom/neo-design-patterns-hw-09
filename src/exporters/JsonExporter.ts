import { DataExporter } from "./DataExporter";
import { writeFileSync, mkdirSync } from "fs";
import { dirname } from "path";

export class JsonExporter extends DataExporter {
  constructor(private outputPath = "dist/users.json") {
    super();
  }

  protected render(): string {
    return JSON.stringify(this.data, null, 2) + "\n";
  }

  protected save(): void {
    mkdirSync(dirname(this.outputPath), { recursive: true });
    writeFileSync(this.outputPath, this.result, "utf8");
  }
}
