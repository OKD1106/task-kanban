import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

// Vitest の globals を使わないため、テストごとの DOM の後片付けを明示的に登録する
afterEach(cleanup);
