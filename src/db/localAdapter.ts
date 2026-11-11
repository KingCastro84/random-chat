import { getTableName } from "drizzle-orm";
import { store } from "./localStore";

function flattenChunks(node: any): any[] {
  if (!node) return [];
  if (Array.isArray(node)) return node.flatMap(flattenChunks);
  if (node.queryChunks) return node.queryChunks.flatMap(flattenChunks);
  if (node.name !== undefined) return [{ type: "col", name: node.name }];
  if (node.constructor?.name === "StringChunk") {
    return [{ type: "str", value: (node.value || []).join("") }];
  }
  if (node.constructor?.name === "Param") {
    return [{ type: "val", value: node.value }];
  }
  return [{ type: "val", value: node }];
}

function evaluateSimpleGroup(items: any[], row: any): boolean {
  let col = null;
  let op = "=";
  let target = undefined;

  for (const item of items) {
    if (item.type === "col") {
      col = item.name;
    } else if (item.type === "str") {
      const trimmed = item.value.trim();
      if (trimmed) op = trimmed;
    } else if (item.type === "val") {
      target = item.value;
    }
  }

  if (!col) return true;
  const actual = row[col];

  if (op === "=" || op === "is") {
    if (actual instanceof Date && target instanceof Date) {
      return actual.getTime() === target.getTime();
    }
    return actual === target;
  }
  if (op === "<>" || op === "!=") {
    return actual !== target;
  }
  if (op === ">=") {
    const a = actual instanceof Date ? actual.getTime() : Number(actual);
    const b = target instanceof Date ? target.getTime() : Number(target);
    return a >= b;
  }
  if (op === "<=") {
    const a = actual instanceof Date ? actual.getTime() : Number(actual);
    const b = target instanceof Date ? target.getTime() : Number(target);
    return a <= b;
  }
  if (op === ">") {
    const a = actual instanceof Date ? actual.getTime() : Number(actual);
    const b = target instanceof Date ? target.getTime() : Number(target);
    return a > b;
  }
  if (op === "<") {
    const a = actual instanceof Date ? actual.getTime() : Number(actual);
    const b = target instanceof Date ? target.getTime() : Number(target);
    return a < b;
  }
  if (op === "in") {
    return Array.isArray(target) && target.includes(actual);
  }

  return true;
}

export function evaluateCond(cond: any, row: any): boolean {
  if (!cond) return true;
  const items = flattenChunks(cond);

  const fullText = items
    .filter((x) => x.type === "str")
    .map((x) => x.value)
    .join("");

  // Check for the custom active match query: ("userA" = ${uid} OR "userB" = ${uid}) AND status = 'active'
  if (
    fullText.includes("userA") &&
    fullText.includes("userB") &&
    fullText.includes("active")
  ) {
    const vals = items.filter((x) => x.type === "val").map((x) => x.value);
    const uid = vals[0];
    return (row.userA === uid || row.userB === uid) && row.status === "active";
  }

  // Split on ' and ' at top level
  let current: any[] = [];
  const andGroups: any[][] = [];
  for (const item of items) {
    if (item.type === "str" && item.value.toLowerCase().includes(" and ")) {
      if (current.length > 0) andGroups.push(current);
      current = [];
    } else if (
      item.type === "str" &&
      (item.value === "(" || item.value === ")")
    ) {
      // parens ignored
    } else {
      current.push(item);
    }
  }
  if (current.length > 0) andGroups.push(current);

  if (andGroups.length > 1) {
    return andGroups.every((grp) => evaluateSimpleGroup(grp, row));
  } else if (andGroups.length === 1) {
    return evaluateSimpleGroup(andGroups[0], row);
  }
  return true;
}

function getTableArray(tableName: string): any[] {
  switch (tableName) {
    case "users":
      return store.users;
    case "posts":
      return store.posts;
    case "votes":
      return store.votes;
    case "comments":
      return store.comments;
    case "match_queue":
      return store.matchQueue;
    case "matches":
      return store.matches;
    case "messages":
      return store.messages;
    case "ads":
      return store.ads;
    case "games":
      return store.games;
    case "businesses":
      return store.businesses;
    default:
      return [];
  }
}

class QueryBuilder implements PromiseLike<any> {
  private tableName: string = "";
  private joins: Array<{
    otherTable: string;
    onCond: any;
    otherCol: string;
    localCol: string;
  }> = [];
  private whereCond: any = null;
  private orderBys: any[] = [];
  private limitNum: number | null = null;
  private selectFields: any = null;

  constructor(fields?: any) {
    this.selectFields = fields;
  }

  from(table: any) {
    this.tableName = getTableName(table);
    return this;
  }

  innerJoin(otherTable: any, onCondition: any) {
    const otherName = getTableName(otherTable);
    // onCondition usually: eq(posts.userId, users.id) or eq(comments.userId, users.id)
    const chunks = flattenChunks(onCondition);
    const cols = chunks.filter((c) => c.type === "col").map((c) => c.name);
    // Usually first col is local, second is other, or vice versa
    this.joins.push({
      otherTable: otherName,
      onCond: onCondition,
      localCol: cols[0] || "userId",
      otherCol: cols[1] || "id",
    });
    return this;
  }

  where(cond: any) {
    this.whereCond = cond;
    return this;
  }

  orderBy(...orders: any[]) {
    this.orderBys.push(...orders);
    return this;
  }

  limit(n: number) {
    this.limitNum = n;
    return this;
  }

  async execute(): Promise<any[]> {
    const rawRows = getTableArray(this.tableName);

    // Apply where filter on primary table
    let rows = rawRows.filter((r) => evaluateCond(this.whereCond, r));

    // Handle Joins
    if (this.joins.length > 0) {
      rows = rows.map((r) => {
        let combined = { ...r };
        for (const j of this.joins) {
          const otherArr = getTableArray(j.otherTable);
          // Try matching localCol to otherCol or vice versa
          const matched = otherArr.find(
            (o) =>
              o[j.otherCol] === r[j.localCol] || o[j.localCol] === r[j.otherCol]
          );
          if (matched) {
            combined = { ...combined, ...matched, id: r.id }; // preserve main id
          }
        }
        return combined;
      });
    }

    // Handle sorting
    if (this.orderBys.length > 0) {
      rows = [...rows].sort((a, b) => {
        for (const ord of this.orderBys) {
          const chunks = flattenChunks(ord);
          const colChunk = chunks.find((c) => c.type === "col");
          const col = colChunk?.name || "createdAt";
          const isDesc = ord?.queryChunks
            ? ord.queryChunks.some(
                (c: any) =>
                  c.constructor?.name === "StringChunk" &&
                  c.value?.[0]?.toLowerCase()?.includes("desc")
              )
            : true;

          const valA = a[col];
          const valB = b[col];
          if (valA === valB) continue;
          if (valA instanceof Date && valB instanceof Date) {
            return isDesc
              ? valB.getTime() - valA.getTime()
              : valA.getTime() - valB.getTime();
          }
          if (isDesc) {
            return valA < valB ? 1 : -1;
          } else {
            return valA > valB ? 1 : -1;
          }
        }
        return 0;
      });
    }

    // Handle limit
    if (this.limitNum !== null && this.limitNum > 0) {
      rows = rows.slice(0, this.limitNum);
    }

    // Handle select mapping and aggregates
    if (this.selectFields) {
      // Check if it's count(*)
      if (
        typeof this.selectFields === "object" &&
        this.selectFields.n &&
        this.selectFields.n.queryChunks
      ) {
        return [{ n: rows.length }];
      }

      // Check for stats aggregates: { impressions, clicks, revenue }
      if (
        typeof this.selectFields === "object" &&
        this.selectFields.impressions &&
        this.selectFields.revenue
      ) {
        const adsList = store.ads;
        const totalImp = adsList.reduce((s, a) => s + (a.impressions || 0), 0);
        const totalClicks = adsList.reduce((s, a) => s + (a.clicks || 0), 0);
        const totalRev = adsList.reduce(
          (s, a) => s + ((a.cpm || 0) * (a.impressions || 0)) / 100000.0,
          0
        );
        return [
          {
            impressions: totalImp,
            clicks: totalClicks,
            revenue: totalRev,
          },
        ];
      }

      // Project fields
      return rows.map((r) => {
        const out: any = {};
        for (const [key, field] of Object.entries(this.selectFields)) {
          const fieldCol = (field as any)?.name || key;
          out[key] = r[fieldCol] !== undefined ? r[fieldCol] : r[key];
        }
        return out;
      });
    }

    return rows;
  }

  then<TResult1 = any[], TResult2 = never>(
    onfulfilled?: ((value: any[]) => TResult1 | PromiseLike<TResult1>) | null,
    onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | null
  ): Promise<TResult1 | TResult2> {
    return this.execute().then(onfulfilled, onrejected);
  }
}

class InsertBuilder implements PromiseLike<any> {
  private tableName: string = "";
  private valuesPayload: any = null;

  constructor(table: any) {
    this.tableName = getTableName(table);
  }

  values(payload: any) {
    this.valuesPayload = payload;
    return this;
  }

  returning() {
    return this;
  }

  async execute(): Promise<any[]> {
    const arr = getTableArray(this.tableName);
    const item = { ...this.valuesPayload };
    if (item.id === undefined) {
      const maxId = arr.reduce((m, x) => Math.max(m, x.id || 0), 0);
      item.id = maxId + 1;
    }
    if (!item.createdAt && this.tableName !== "votes" && this.tableName !== "match_queue") {
      item.createdAt = new Date();
    }
    if (this.tableName === "match_queue" && !item.since) {
      item.since = new Date();
    }

    arr.push(item);
    store.save();
    return [item];
  }

  then<TResult1 = any[], TResult2 = never>(
    onfulfilled?: ((value: any[]) => TResult1 | PromiseLike<TResult1>) | null,
    onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | null
  ): Promise<TResult1 | TResult2> {
    return this.execute().then(onfulfilled, onrejected);
  }
}

class UpdateBuilder implements PromiseLike<any> {
  private tableName: string = "";
  private setPayload: any = null;
  private whereCond: any = null;

  constructor(table: any) {
    this.tableName = getTableName(table);
  }

  set(payload: any) {
    this.setPayload = payload;
    return this;
  }

  where(cond: any) {
    this.whereCond = cond;
    return this;
  }

  async execute(): Promise<any[]> {
    const arr = getTableArray(this.tableName);
    const updated: any[] = [];

    for (let i = 0; i < arr.length; i++) {
      const row = arr[i];
      if (evaluateCond(this.whereCond, row)) {
        for (const [k, v] of Object.entries(this.setPayload)) {
          if (v && typeof v === "object" && (v as any).queryChunks) {
            const chunks = flattenChunks(v);
            const str = chunks
              .filter((c) => c.type === "str")
              .map((c) => c.value)
              .join("");
            if (str.includes("+ 1")) {
              row[k] = (row[k] || 0) + 1;
            } else if (str.includes("- 1")) {
              row[k] = Math.max(0, (row[k] || 0) - 1);
            }
          } else {
            row[k] = v;
          }
        }
        updated.push(row);
      }
    }

    store.save();
    return updated;
  }

  then<TResult1 = any[], TResult2 = never>(
    onfulfilled?: ((value: any[]) => TResult1 | PromiseLike<TResult1>) | null,
    onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | null
  ): Promise<TResult1 | TResult2> {
    return this.execute().then(onfulfilled, onrejected);
  }
}

class DeleteBuilder implements PromiseLike<any> {
  private tableName: string = "";
  private whereCond: any = null;

  constructor(table: any) {
    this.tableName = getTableName(table);
  }

  where(cond: any) {
    this.whereCond = cond;
    return this;
  }

  async execute(): Promise<any> {
    const arr = getTableArray(this.tableName);
    for (let i = arr.length - 1; i >= 0; i--) {
      if (evaluateCond(this.whereCond, arr[i])) {
        arr.splice(i, 1);
      }
    }
    store.save();
    return { count: 1 };
  }

  then<TResult1 = any, TResult2 = never>(
    onfulfilled?: ((value: any) => TResult1 | PromiseLike<TResult1>) | null,
    onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | null
  ): Promise<TResult1 | TResult2> {
    return this.execute().then(onfulfilled, onrejected);
  }
}

export const localDb = {
  select: (fields?: any) => new QueryBuilder(fields),
  insert: (table: any) => new InsertBuilder(table),
  update: (table: any) => new UpdateBuilder(table),
  delete: (table: any) => new DeleteBuilder(table),
};

