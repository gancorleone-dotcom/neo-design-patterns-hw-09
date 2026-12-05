import { readFileSync } from "fs";
import type { UserData } from "../data/UserData";

export class JsonIterator implements Iterable<UserData> {
  private users: UserData[];

  constructor(filePath: string) {
    const parsed: unknown = JSON.parse(readFileSync(filePath, "utf8"));

    if (
      !Array.isArray(parsed) ||
      !parsed.every((user: unknown): user is UserData =>
        typeof user === "object" &&
        user !== null &&
        "id" in user &&
        typeof user.id === "number" &&
        Number.isInteger(user.id) &&
        "name" in user &&
        typeof user.name === "string" &&
        "email" in user &&
        typeof user.email === "string" &&
        "phone" in user &&
        typeof user.phone === "string"
      )
    ) {
      throw new Error("JSON-файл містить некоректні дані користувачів.");
    }

    this.users = parsed;
  }

  *[Symbol.iterator](): IterableIterator<UserData> {
    for (const user of this.users) {
      yield { ...user };
    }
  }
}
