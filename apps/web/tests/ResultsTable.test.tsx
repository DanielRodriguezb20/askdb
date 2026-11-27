import type { QueryColumn } from "@askdb/shared";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ResultsTable } from "../src/components/ResultsTable";

const columns: QueryColumn[] = [
  { name: "region", type: "text" },
  { name: "clientes", type: "number" },
];

function makeRows(count: number): unknown[][] {
  return Array.from({ length: count }, (_, index) => [`Region ${index + 1}`, index + 1]);
}

describe("ResultsTable", () => {
  it("pagina los resultados de diez en diez", () => {
    render(<ResultsTable columns={columns} rows={makeRows(12)} />);

    expect(screen.getByText("1–10 de 12 filas")).toBeInTheDocument();
    expect(screen.getByText("Region 1")).toBeInTheDocument();
    expect(screen.queryByText("Region 11")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Siguiente" }));

    expect(screen.getByText("11–12 de 12 filas")).toBeInTheDocument();
    expect(screen.getByText("Region 11")).toBeInTheDocument();
    expect(screen.queryByText("Region 1")).not.toBeInTheDocument();
  });

  it("ordena por la columna seleccionada y alterna la dirección", () => {
    render(
      <ResultsTable
        columns={columns}
        rows={[
          ["B", 2],
          ["A", 3],
          ["C", 1],
        ]}
      />,
    );

    const header = screen.getAllByRole("button", { name: /clientes/i })[0];
    if (!header) throw new Error("No se encontró el encabezado de clientes");
    const firstDataRow = () => screen.getAllByRole("row")[1]?.textContent ?? "";

    fireEvent.click(header);
    expect(firstDataRow()).toContain("C");

    fireEvent.click(header);
    expect(firstDataRow()).toContain("A");
  });

  it("avisa cuando el resultado viene truncado", () => {
    render(<ResultsTable columns={columns} rows={makeRows(2)} truncated />);
    expect(screen.getByText("Truncado por límite")).toBeInTheDocument();
  });

  it("muestra un mensaje cuando no hay filas", () => {
    render(<ResultsTable columns={columns} rows={[]} />);
    expect(screen.getByText("La consulta no devolvió filas.")).toBeInTheDocument();
    expect(screen.getByText("0 filas")).toBeInTheDocument();
  });
});
