import { describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  Breadcrumb,
  BreadcrumbItem,
  Button,
  Modal,
  ModalBody,
  ModalPanel,
  ModalTitle,
  Pagination,
  PaginationEllipsis,
  PaginationLink,
  Wishlist,
  cls,
} from "../src/index.js";

describe("Pagination", () => {
  it("renders the <nav><ul><li><a> structure the CSS documents", () => {
    // Regression: links used to be direct children of the <ul>.
    render(
      <Pagination>
        <PaginationLink href="?p=1" current>1</PaginationLink>
        <PaginationLink href="?p=2">2</PaginationLink>
        <PaginationEllipsis />
      </Pagination>,
    );
    const nav = screen.getByRole("navigation", { name: "Pagination" });
    const list = within(nav).getByRole("list");
    expect(list).toHaveClass(cls.pagination);
    const children = Array.from(list.children);
    expect(children.map((c) => c.tagName)).toEqual(["LI", "LI", "LI"]);
    expect(children[0].firstElementChild!.tagName).toBe("A");
    expect(children[2].firstElementChild!.tagName).toBe("SPAN");
    expect(screen.getByRole("link", { name: "1" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "2" })).not.toHaveAttribute("aria-current");
  });

  it("makes a disabled link inert", () => {
    render(
      <Pagination>
        <PaginationLink href="?p=0" disabled>Previous</PaginationLink>
      </Pagination>,
    );
    const a = screen.getByText("Previous");
    expect(a).toHaveAttribute("aria-disabled", "true");
    expect(a).not.toHaveAttribute("href");
  });
});

describe("Breadcrumb", () => {
  it("puts the sk-breadcrumb root class on the nav", () => {
    // Regression: without the root class the separator token is undefined and
    // no separators render.
    render(
      <Breadcrumb className="mine">
        <BreadcrumbItem>Home</BreadcrumbItem>
        <BreadcrumbItem current>Shoes</BreadcrumbItem>
      </Breadcrumb>,
    );
    const nav = screen.getByRole("navigation", { name: "Breadcrumb" });
    expect(nav).toHaveClass(cls.breadcrumb, "mine");
    expect(within(nav).getByRole("list")).toHaveClass(cls.breadcrumbList);
  });
});

describe("Button loading", () => {
  it("does not fire onClick by pointer or keyboard while loading", async () => {
    // Regression: the CSS only blocks the pointer, so Enter/Space still fired.
    const onClick = vi.fn();
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<Button loading onClick={onClick}>Save</Button>);
    const btn = screen.getByRole("button", { name: "Save" });
    expect(btn).toHaveAttribute("aria-busy", "true");

    await user.click(btn);
    btn.focus();
    await user.keyboard("{Enter}");
    await user.keyboard(" ");
    expect(onClick).not.toHaveBeenCalled();
  });

  it("does not submit its form while loading", async () => {
    const onSubmit = vi.fn((e: React.FormEvent) => e.preventDefault());
    const user = userEvent.setup();
    render(
      <form onSubmit={onSubmit}>
        <Button type="submit" loading>Pay</Button>
      </form>,
    );
    screen.getByRole("button", { name: "Pay" }).focus();
    await user.keyboard("{Enter}");
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("fires normally when not loading", async () => {
    const onClick = vi.fn();
    const user = userEvent.setup();
    render(<Button onClick={onClick}>Go</Button>);
    await user.click(screen.getByRole("button", { name: "Go" }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("guards the anchor form too", async () => {
    const onClick = vi.fn();
    const user = userEvent.setup();
    render(<Button as="a" href="#x" loading onClick={onClick}>Link</Button>);
    await user.click(screen.getByText("Link"));
    expect(onClick).not.toHaveBeenCalled();
  });
});

describe("Modal labelling", () => {
  // The dialog stays closed in these tests; only its attributes are checked.
  const dialog = () => document.querySelector("dialog")!;

  it("points aria-labelledby at the default title id", () => {
    render(
      <Modal open={false}>
        <ModalPanel><ModalTitle>Confirm</ModalTitle></ModalPanel>
      </Modal>,
    );
    const id = dialog().getAttribute("aria-labelledby")!;
    expect(document.getElementById(id)).toHaveTextContent("Confirm");
  });

  it("follows a consumer-supplied title id", () => {
    // Regression: it always pointed at the generated id, which no element had.
    render(
      <Modal open={false}>
        <ModalPanel><ModalTitle id="mine">Confirm</ModalTitle></ModalPanel>
      </Modal>,
    );
    expect(dialog()).toHaveAttribute("aria-labelledby", "mine");
  });

  it("omits aria-labelledby when there is no title", () => {
    render(
      <Modal open={false}>
        <ModalPanel><ModalBody>No title here</ModalBody></ModalPanel>
      </Modal>,
    );
    expect(dialog()).not.toHaveAttribute("aria-labelledby");
  });

  it("leaves naming to an explicit aria-label", () => {
    render(
      <Modal open={false} aria-label="Cart">
        <ModalPanel><ModalTitle>Confirm</ModalTitle></ModalPanel>
      </Modal>,
    );
    expect(dialog()).toHaveAttribute("aria-label", "Cart");
    expect(dialog()).not.toHaveAttribute("aria-labelledby");
  });
});

describe("Wishlist", () => {
  it("keeps a constant label and carries state in aria-pressed", async () => {
    // Regression: the label flipped to "Remove from wishlist" while
    // aria-pressed was also true, announcing a contradiction.
    const onPressedChange = vi.fn();
    const user = userEvent.setup();
    render(<Wishlist onPressedChange={onPressedChange} />);
    const btn = screen.getByRole("button", { name: "Add to wishlist" });
    expect(btn).toHaveAttribute("aria-pressed", "false");

    await user.click(btn);
    expect(btn).toHaveAttribute("aria-pressed", "true");
    expect(btn).toHaveAccessibleName("Add to wishlist");
    expect(onPressedChange).toHaveBeenCalledWith(true);
  });
});
