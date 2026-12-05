import { CsvExporter } from "./exporters/CsvExporter";
import { JsonExporter } from "./exporters/JsonExporter";
import { XmlExporter } from "./exporters/XmlExporter";
import type { DataExporter } from "./exporters/DataExporter";

const exporters: DataExporter[] = [
  new CsvExporter(),
  new JsonExporter(),
  new XmlExporter(),
];

async function main(): Promise<void> {
  await Promise.all(exporters.map((exporter) => exporter.export()));

  console.log("Експорт завершено:");
  console.log("dist/users.csv");
  console.log("dist/users.json");
  console.log("dist/users.xml");
}

main().catch((error: unknown) => {
  const message =
    error instanceof Error ? error.message : String(error);

  console.error(`Не вдалося виконати експорт: ${message}`);
  process.exitCode = 1;
});
