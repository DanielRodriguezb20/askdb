import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";

import { QueryInput } from "../src/components/QueryInput";

function Harness({ onSubmit }: { onSubmit: (question: string) => void }) {
  const [value, setValue] = useState("");
  return <QueryInput value={value} onChange={setValue} onSubmit={onSubmit} pending={false} />;
}

describe("QueryInput", () => {
  it("envía con Enter y recorta espacios", () => {
    const onSubmit = vi.fn();
    render(<Harness onSubmit={onSubmit} />);

    const textarea = screen.getByLabelText("Pregunta en español");
    fireEvent.change(textarea, { target: { value: "  ¿Cuántos clientes hay?  " } });
    fireEvent.keyDown(textarea, { key: "Enter" });

    expect(onSubmit).toHaveBeenCalledWith("¿Cuántos clientes hay?");
  });

  it("no envía con Shift + Enter", () => {
    const onSubmit = vi.fn();
    render(<Harness onSubmit={onSubmit} />);

    const textarea = screen.getByLabelText("Pregunta en español");
    fireEvent.change(textarea, { target: { value: "Pregunta válida" } });
    fireEvent.keyDown(textarea, { key: "Enter", shiftKey: true });

    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("deshabilita el botón con una pregunta demasiado corta", () => {
    render(<Harness onSubmit={vi.fn()} />);

    const textarea = screen.getByLabelText("Pregunta en español");
    fireEvent.change(textarea, { target: { value: "ok" } });

    expect(screen.getByRole("button", { name: "Consultar" })).toBeDisabled();
  });
});
