const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const { DataExporter } = require("../dist/exporters/DataExporter");
const { CsvExporter } = require("../dist/exporters/CsvExporter");
const { JsonExporter } = require("../dist/exporters/JsonExporter");
const { XmlExporter } = require("../dist/exporters/XmlExporter");
const { CsvIterator } = require("../dist/iterators/CsvIterator");
const { JsonIterator } = require("../dist/iterators/JsonIterator");
const { XmlIterator } = require("../dist/iterators/XmlIterator");

const formats = [
  ["csv", CsvExporter, CsvIterator],
  ["json", JsonExporter, JsonIterator],
  ["xml", XmlExporter, XmlIterator],
];

const alice = {
  id: 1,
  name: "Alice",
  email: "alice@example.test",
  phone: "00123",
};

const zed = {
  id: 2,
  name: 'Zed, "А & <Б>"',
  email: "zed&team@example.test",
  phone: "0007\r\n123",
};

function temporaryDirectory(t) {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), "hw09-"));
  t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
  return directory;
}

function localExporter(Exporter, file, users) {
  const exporter = new Exporter(file);

  exporter.load = async function () {
    this.data = users.map((user) => ({ ...user }));
  };

  return exporter;
}

test("Шаблонний метод зберігає порядок кроків і виконує hooks перед записом", async () => {
  const calls = [];

  class TracedExporter extends DataExporter {
    async load() {
      calls.push("load");
      this.data = [{ ...zed }, { ...alice }];
    }
    transform() {
      calls.push("transform");
      super.transform();
    }
    beforeRender() {
      calls.push("beforeRender");
    }
    render() {
      calls.push("render");
      return this.data.map((user) => user.name).join("|");
    }
    afterRender() {
      calls.push("afterRender");
      this.result += "|hook";
    }
    save() {
      calls.push("save");
      this.saved = this.result;
    }
  }

  const exporter = new TracedExporter();
  await exporter.export();

  assert.deepEqual(calls, [
    "load", "transform", "beforeRender", "render", "afterRender", "save",
  ]);
  assert.equal(exporter.saved, `Alice|${zed.name}|hook`);
});

test("Три формати зберігають дані, сортують і відкидають зайві поля", async (t) => {
  const directory = temporaryDirectory(t);
  const input = [
    { ...zed, company: { name: "Extra" } },
    { ...alice, username: "extra" },
  ];
  const original = JSON.stringify(input);

  for (const [extension, Exporter, Iterator] of formats) {
    const file = path.join(directory, "nested", `users.${extension}`);
    await localExporter(Exporter, file, input).export();

    assert.deepEqual([...new Iterator(file)], [alice, zed]);
  }

  assert.equal(JSON.stringify(input), original);

  const xml = fs.readFileSync(path.join(directory, "nested", "users.xml"), "utf8");
  assert.ok(xml.includes("&amp;"));
  assert.ok(xml.includes("&lt;Б&gt;"));
  assert.match(
    xml,
    /<!-- Експорт згенеровано: \d{4}-\d{2}-\d{2}T[^ ]+ -->\n$/
  );
});

test("Усі формати підтримують порожній список та одного користувача", async (t) => {
  const directory = temporaryDirectory(t);

  for (const [extension, Exporter, Iterator] of formats) {
    for (const users of [[], [alice]]) {
      const file = path.join(directory, `users.${extension}`);
      await localExporter(Exporter, file, users).export();
      assert.deepEqual([...new Iterator(file)], users);
    }
  }
});

test("Повторні й паралельні обходи незалежні, файли та внутрішні дані не змінюються", async (t) => {
  const directory = temporaryDirectory(t);

  for (const [extension, Exporter, Iterator] of formats) {
    const file = path.join(directory, `users.${extension}`);
    await localExporter(Exporter, file, [alice, zed]).export();
    const before = fs.readFileSync(file);

    const iterable = new Iterator(file);
    const first = iterable[Symbol.iterator]();
    const second = iterable[Symbol.iterator]();

    const firstUser = first.next().value;
    firstUser.name = "Змінено";

    assert.deepEqual(second.next().value, alice);
    assert.deepEqual(first.next().value, zed);
    assert.equal(first.next().done, true);
    assert.deepEqual([...iterable], [alice, zed]);
    assert.deepEqual(fs.readFileSync(file), before);
  }
});

test("Ітератори відхиляють пошкоджені дані та повідомляють про відсутні файли", (t) => {
  const directory = temporaryDirectory(t);

  const invalidCases = [
    [CsvIterator, 'id,name,email,phone\n1,"Незакрито,email,phone'],
    [CsvIterator, "id,name,email,phone\nabc,Alice,a@example.test,001"],
    [JsonIterator, JSON.stringify([{ ...alice, id: "1" }])],
    [JsonIterator, "{broken"],
    [XmlIterator, "<users><user></users>"],
    [XmlIterator, "<users><user><id>1</id></user></users>"],
  ];

  for (const [Iterator, content] of invalidCases) {
    const file = path.join(directory, "invalid.txt");
    fs.writeFileSync(file, content);
    assert.throws(() => new Iterator(file));
  }

  for (const [, , Iterator] of formats) {
    assert.throws(
      () => new Iterator(path.join(directory, "missing")),
      /ENOENT/
    );
  }
});

test("Помилка завантаження або форматування зупиняє алгоритм до збереження", async () => {
  class FailingExporter extends DataExporter {
    constructor(stage) {
      super();
      this.stage = stage;
      this.saved = false;
    }
    async load() {
      if (this.stage === "load") {
        throw new Error("load failed");
      }
      this.data = [{ ...alice }];
    }
    render() {
      throw new Error("render failed");
    }
    save() {
      this.saved = true;
    }
  }

  for (const stage of ["load", "render"]) {
    const exporter = new FailingExporter(stage);
    await assert.rejects(exporter.export(), new RegExp(`${stage} failed`));
    assert.equal(exporter.saved, false);
  }
});
