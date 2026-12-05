import { readFileSync } from "fs";
import type { UserData } from "../data/UserData";

export class CsvIterator implements Iterable<UserData> {
  private users: UserData[];

  constructor(filePath: string) {
    const text = readFileSync(filePath, "utf8").replace(/^\uFEFF/, "");
    const [header, ...rows] = this.parse(text);

    if (
      !header ||
      header.length !== 4 ||
      header.join(",") !== "id,name,email,phone"
    ) {
      throw new Error("CSV-файл має містити заголовок id,name,email,phone.");
    }

    this.users = rows.map((row, index) => {
      const [idText, name, email, phone] = row;
      const id = Number(idText);

      if (
        row.length !== 4 ||
        idText.trim() === "" ||
        !Number.isInteger(id)
      ) {
        throw new Error(`Некоректний запис CSV: ${index + 2}.`);
      }

      return { id, name, email, phone };
    });
  }

  *[Symbol.iterator](): IterableIterator<UserData> {
    for (const user of this.users) {
      yield { ...user };
    }
  }

  private parse(text: string): string[][] {
    const rows: string[][] = [];
    let row: string[] = [];
    let field = "";
    let quoted = false;
    let closedQuote = false;

    for (let index = 0; index < text.length; index += 1) {
      const char = text[index];

      if (quoted) {
        if (char === '"') {
          if (text[index + 1] === '"') {
            field += '"';
            index += 1;
          } else {
            quoted = false;
            closedQuote = true;
          }
        } else {
          field += char;
        }
        continue;
      }

      if (char === '"') {
        if (field !== "" || closedQuote) {
          throw new Error("Некоректне розташування лапок у CSV.");
        }
        quoted = true;
      } else if (char === ",") {
        row.push(field);
        field = "";
        closedQuote = false;
      } else if (char === "\r" || char === "\n") {
        row.push(field);
        rows.push(row);
        row = [];
        field = "";
        closedQuote = false;

        if (char === "\r" && text[index + 1] === "\n") {
          index += 1;
        }
      } else {
        if (closedQuote) {
          throw new Error("Зайві символи після закривальної лапки CSV.");
        }
        field += char;
      }
    }

    if (quoted) {
      throw new Error("Незакриті лапки у CSV.");
    }

    if (field !== "" || row.length > 0 || closedQuote) {
      row.push(field);
      rows.push(row);
    }

    return rows;
  }
}
