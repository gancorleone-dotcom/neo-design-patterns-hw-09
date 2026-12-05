import type { UserData } from "../data/UserData";
import fetch from "node-fetch";

function isUserData(value: unknown): value is UserData {
  return (
    typeof value === "object" &&
    value !== null &&
    "id" in value &&
    typeof value.id === "number" &&
    Number.isInteger(value.id) &&
    "name" in value &&
    typeof value.name === "string" &&
    "email" in value &&
    typeof value.email === "string" &&
    "phone" in value &&
    typeof value.phone === "string"
  );
}

export abstract class DataExporter {
  protected data: UserData[] = [];
  protected result = "";

  public async export(): Promise<void> {
    this.data = [];
    this.result = "";

    await this.load();
    this.transform();
    this.beforeRender();
    this.result = this.render();
    this.afterRender();
    this.save();
  }

  protected async load(): Promise<void> {
    const response = await fetch(
      "https://jsonplaceholder.typicode.com/users",
      { timeout: 15000 }
    );

    if (!response.ok) {
      throw new Error(
        `Не вдалося завантажити користувачів: HTTP ${response.status}`
      );
    }

    const users: unknown = await response.json();

    if (!Array.isArray(users) || !users.every(isUserData)) {
      throw new Error("API повернув некоректні дані користувачів.");
    }

    this.data = users;
  }

  protected transform(): void {
    this.data = this.data
      .map(({ id, name, email, phone }) => ({
        id,
        name,
        email,
        phone,
      }))
      .sort((first, second) => first.name.localeCompare(second.name));
  }

  protected beforeRender(): void {
    // Необов’язковий крок перед форматуванням.
  }

  protected afterRender(): void {
    // Необов’язковий крок після форматування.
  }

  protected abstract render(): string;
  protected abstract save(): void;
}
