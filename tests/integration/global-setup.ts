import { recreateDatabase, testDatabaseUrl } from "../database";

export default async function setup() {
  await recreateDatabase(testDatabaseUrl("TEST_DATABASE_URL"));
}
