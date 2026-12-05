import { readFileSync } from "fs";
import type { UserData } from "../data/UserData";
import { XMLParser, XMLValidator } from "fast-xml-parser";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export class XmlIterator implements Iterable<UserData> {
  private users: UserData[];

  constructor(filePath: string) {
    const text = readFileSync(filePath, "utf8");
    const validation = XMLValidator.validate(text);

    if (validation !== true) {
      throw new Error(`Некоректний XML: ${validation.err.msg}`);
    }

    const parser = new XMLParser({
      parseTagValue: false,
      htmlEntities: true,
      trimValues: false,
      ignoreDeclaration: true,
      isArray: (_name, nodePath) => nodePath === "users.user",
    });

    const parsed: unknown = parser.parse(text);

    if (!isRecord(parsed) || !("users" in parsed)) {
      throw new Error("XML-файл має містити кореневий елемент users.");
    }

    const root = parsed.users;
    let records: unknown[];

    if (typeof root === "string" && root.trim() === "") {
      records = [];
    } else if (isRecord(root) && Array.isArray(root.user)) {
      records = root.user;
    } else {
      throw new Error("Некоректна структура користувачів у XML.");
    }

    this.users = records.map((user, index) => {
      if (
        !isRecord(user) ||
        typeof user.id !== "string" ||
        user.id.trim() === "" ||
        !Number.isInteger(Number(user.id)) ||
        typeof user.name !== "string" ||
        typeof user.email !== "string" ||
        typeof user.phone !== "string"
      ) {
        throw new Error(`Некоректний користувач у XML: ${index + 1}.`);
      }

      return {
        id: Number(user.id),
        name: user.name,
        email: user.email,
        phone: user.phone,
      };
    });
  }

  *[Symbol.iterator](): IterableIterator<UserData> {
    for (const user of this.users) {
      yield { ...user };
    }
  }
}
