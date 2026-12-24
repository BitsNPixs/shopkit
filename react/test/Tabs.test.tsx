import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { Tab, Tabs, TabsList, TabsPanel } from "../src/index.js";

const tab = (name: string) => screen.getByRole("tab", { name });
const selectedTab = () => screen.getByRole("tab", { selected: true });

function Basic(props: { defaultValue?: string; firstDisabled?: boolean; dir?: "rtl" }) {
  return (
    <Tabs defaultValue={props.defaultValue}>
      {/* jsdom does not derive CSS `direction` from the dir attribute, so the
          RTL case sets it inline — the component reads the computed style. */}
      <TabsList style={props.dir ? { direction: props.dir } : undefined}>
        <Tab value="a" disabled={props.firstDisabled}>A</Tab>
        <Tab value="b">B</Tab>
        <Tab value="c">C</Tab>
      </TabsList>
      <TabsPanel value="a">panel a</TabsPanel>
      <TabsPanel value="b">panel b</TabsPanel>
      <TabsPanel value="c">panel c</TabsPanel>
    </Tabs>
  );
}

describe("Tabs", () => {
  it("selects the first tab when neither value nor defaultValue is given", () => {
    // Regression: every tab used to be tabIndex=-1 and every panel hidden,
    // leaving the widget unreachable by keyboard.
    render(<Basic />);
    expect(selectedTab()).toHaveTextContent("A");
    expect(tab("A")).toHaveAttribute("tabindex", "0");
    expect(tab("B")).toHaveAttribute("tabindex", "-1");
    expect(screen.getByText("panel a")).toBeVisible();
    expect(screen.getByText("panel b")).not.toBeVisible();
  });

  it("skips a disabled first tab when picking the default", () => {
    render(<Basic firstDisabled />);
    expect(selectedTab()).toHaveTextContent("B");
    expect(tab("A")).toBeDisabled();
  });

  it("honours defaultValue", () => {
    render(<Basic defaultValue="c" />);
    expect(selectedTab()).toHaveTextContent("C");
  });

  it("produces resolvable ids for values containing spaces and punctuation", () => {
    // Regression: "Size guide" produced an id with a space, so aria-controls
    // parsed as two IDREFs and resolved to nothing.
    render(
      <Tabs defaultValue="Size guide">
        <TabsList>
          <Tab value="Size guide">Size guide</Tab>
          <Tab value="Q&A / reviews">Q&amp;A</Tab>
        </TabsList>
        <TabsPanel value="Size guide">sizes</TabsPanel>
        <TabsPanel value="Q&A / reviews">reviews</TabsPanel>
      </Tabs>,
    );
    const tabs = screen.getAllByRole("tab");
    const ids = new Set<string>();
    for (const t of tabs) {
      expect(t.id).not.toMatch(/\s/);
      const controls = t.getAttribute("aria-controls")!;
      expect(controls).not.toMatch(/\s/);
      const panel = document.getElementById(controls);
      expect(panel).not.toBeNull();
      expect(panel!.getAttribute("aria-labelledby")).toBe(t.id);
      ids.add(t.id).add(controls);
    }
    expect(ids.size).toBe(4);
  });

  it("does not collide ids for values that differ only by an escaped character", () => {
    render(
      <Tabs defaultValue="a b">
        <TabsList>
          <Tab value="a b">one</Tab>
          <Tab value="a_20b">two</Tab>
        </TabsList>
        <TabsPanel value="a b">1</TabsPanel>
        <TabsPanel value="a_20b">2</TabsPanel>
      </Tabs>,
    );
    const [one, two] = screen.getAllByRole("tab");
    expect(one.id).not.toBe(two.id);
  });

  it("moves with arrow keys, Home and End, wrapping at the ends", async () => {
    const user = userEvent.setup();
    render(<Basic defaultValue="a" />);
    tab("A").focus();
    await user.keyboard("{ArrowRight}");
    expect(selectedTab()).toHaveTextContent("B");
    expect(tab("B")).toHaveFocus();
    await user.keyboard("{End}");
    expect(selectedTab()).toHaveTextContent("C");
    await user.keyboard("{ArrowRight}");
    expect(selectedTab()).toHaveTextContent("A");
    await user.keyboard("{ArrowLeft}");
    expect(selectedTab()).toHaveTextContent("C");
    await user.keyboard("{Home}");
    expect(selectedTab()).toHaveTextContent("A");
  });

  it("mirrors the arrow keys under RTL", async () => {
    // Regression: ArrowRight always advanced in DOM order, which is visually
    // backwards in a right-to-left tab list.
    const user = userEvent.setup();
    render(<Basic defaultValue="a" dir="rtl" />);
    tab("A").focus();
    await user.keyboard("{ArrowLeft}");
    expect(selectedTab()).toHaveTextContent("B");
    await user.keyboard("{ArrowRight}");
    expect(selectedTab()).toHaveTextContent("A");
  });

  it("skips disabled tabs during keyboard navigation", async () => {
    const user = userEvent.setup();
    render(
      <Tabs defaultValue="a">
        <TabsList>
          <Tab value="a">A</Tab>
          <Tab value="b" disabled>B</Tab>
          <Tab value="c">C</Tab>
        </TabsList>
      </Tabs>,
    );
    tab("A").focus();
    await user.keyboard("{ArrowRight}");
    expect(selectedTab()).toHaveTextContent("C");
  });

  it("lets a consumer cancel keyboard handling with preventDefault", async () => {
    const user = userEvent.setup();
    render(
      <Tabs defaultValue="a">
        <TabsList onKeyDown={(e) => e.preventDefault()}>
          <Tab value="a">A</Tab>
          <Tab value="b">B</Tab>
        </TabsList>
      </Tabs>,
    );
    tab("A").focus();
    await user.keyboard("{ArrowRight}");
    expect(selectedTab()).toHaveTextContent("A");
  });

  it("works controlled and reports changes", async () => {
    const onValueChange = vi.fn();
    const user = userEvent.setup();
    function Host() {
      const [v, setV] = useState("a");
      return (
        <Tabs value={v} onValueChange={(next) => { onValueChange(next); setV(next); }}>
          <TabsList>
            <Tab value="a">A</Tab>
            <Tab value="b">B</Tab>
          </TabsList>
        </Tabs>
      );
    }
    render(<Host />);
    await user.click(tab("B"));
    expect(onValueChange).toHaveBeenCalledWith("b");
    expect(selectedTab()).toHaveTextContent("B");
  });
});
