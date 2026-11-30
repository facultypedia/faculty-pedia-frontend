import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import DemoRequestModal from "@/components/DemoRequest/DemoRequestModal";
import { isValidWhatsappNumber, DEMO_TIME_SLOTS } from "@/components/DemoRequest/demo-request-options";

vi.mock("@/components/server/demo-request.routes", () => ({
  submitDemoRequest: vi.fn(),
}));

import { submitDemoRequest } from "@/components/server/demo-request.routes";

const SUCCESS =
  "Your free demo request has been submitted successfully. Our team will contact you shortly to arrange your demo.";

const courseContext = {
  educatorId: "64b000000000000000000001",
  educatorName: "HP Sir",
  courseId: "64b000000000000000000002",
  courseName: "Complete Organic Chemistry",
  examCategories: ["IIT-JEE", "NEET"],
  defaultCourseType: "one-to-one" as const,
};

const fillValidForm = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.type(screen.getByLabelText(/Student Name/), "Riya Sharma");
  await user.type(screen.getByLabelText(/WhatsApp Number/), "9876543210");
  await user.click(screen.getByRole("radio", { name: "NEET" }));
  for (const label of ["8:00 AM – 9:00 AM", "1:00 PM – 2:00 PM", "9:00 PM – 10:00 PM"]) {
    await user.click(screen.getByRole("button", { name: label }));
  }
};

describe("isValidWhatsappNumber", () => {
  it.each([
    ["9876543210", true],
    ["+91 98765 43210", true],
    ["09876543210", true],
    ["+1 415 555 2671", true],
    ["5876543210", false],
    ["12345", false],
    ["98765abc10", false],
  ])("%s → %s", (value, expected) => {
    expect(isValidWhatsappNumber(value)).toBe(expected);
  });
});

describe("DEMO_TIME_SLOTS", () => {
  it("covers 8 AM to 10 PM IST in one-hour slots", () => {
    expect(DEMO_TIME_SLOTS).toHaveLength(14);
    expect(DEMO_TIME_SLOTS[0].label).toBe("8:00 AM – 9:00 AM");
    expect(DEMO_TIME_SLOTS[13].label).toBe("9:00 PM – 10:00 PM");
  });
});

describe("DemoRequestModal", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders nothing when closed", () => {
    const { container } = render(
      <DemoRequestModal isOpen={false} onClose={() => {}} context={courseContext} />
    );
    expect(container).toBeEmptyDOMElement();
  });

  it("preselects the course type from the page and shows the context", () => {
    render(<DemoRequestModal isOpen onClose={() => {}} context={courseContext} />);
    expect(screen.getByRole("radio", { name: "1-1 Live Course" })).toHaveAttribute("aria-checked", "true");
    expect(screen.getByRole("radio", { name: "Pay Per Hour" })).toHaveAttribute("aria-checked", "false");
    expect(screen.getByRole("dialog")).toHaveTextContent("HP Sir");
    expect(screen.getByRole("dialog")).toHaveTextContent("Complete Organic Chemistry");
  });

  it("lets the student change the preselected course type", async () => {
    const user = userEvent.setup();
    render(<DemoRequestModal isOpen onClose={() => {}} context={courseContext} />);
    await user.click(screen.getByRole("radio", { name: "Pay Per Hour" }));
    expect(screen.getByRole("radio", { name: "Pay Per Hour" })).toHaveAttribute("aria-checked", "true");
    expect(screen.getByRole("radio", { name: "1-1 Live Course" })).toHaveAttribute("aria-checked", "false");
  });

  it("blocks submission with fewer than 3 time slots", async () => {
    const user = userEvent.setup();
    render(<DemoRequestModal isOpen onClose={() => {}} context={courseContext} />);
    await user.type(screen.getByLabelText(/Student Name/), "Riya Sharma");
    await user.type(screen.getByLabelText(/WhatsApp Number/), "9876543210");
    await user.click(screen.getByRole("radio", { name: "NEET" }));
    await user.click(screen.getByRole("button", { name: "8:00 AM – 9:00 AM" }));
    await user.click(screen.getByRole("button", { name: "9:00 AM – 10:00 AM" }));
    expect(screen.getByText("2 selected · min 3")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Request Free Demo" }));

    expect(screen.getByText("Select at least 3 preferred time slots.")).toBeInTheDocument();
    expect(submitDemoRequest).not.toHaveBeenCalled();
  });

  it("validates name, WhatsApp number and exam on submit", async () => {
    const user = userEvent.setup();
    render(<DemoRequestModal isOpen onClose={() => {}} context={courseContext} />);
    await user.type(screen.getByLabelText(/WhatsApp Number/), "12345");
    await user.click(screen.getByRole("button", { name: "Request Free Demo" }));

    expect(screen.getByText("Please enter the student's name.")).toBeInTheDocument();
    expect(screen.getByText(/Enter a valid 10-digit mobile number/)).toBeInTheDocument();
    expect(screen.getByText("Select the exam you're preparing for.")).toBeInTheDocument();
    expect(submitDemoRequest).not.toHaveBeenCalled();
  });

  it("submits the request with page context and shows the success message", async () => {
    vi.mocked(submitDemoRequest).mockResolvedValue({ success: true });
    const user = userEvent.setup();
    render(<DemoRequestModal isOpen onClose={() => {}} context={courseContext} />);
    await fillValidForm(user);
    await user.click(screen.getByRole("button", { name: "Request Free Demo" }));

    await waitFor(() => expect(screen.getByText(SUCCESS)).toBeInTheDocument());
    expect(submitDemoRequest).toHaveBeenCalledTimes(1);
    expect(submitDemoRequest).toHaveBeenCalledWith(
      expect.objectContaining({
        studentName: "Riya Sharma",
        whatsappNumber: "9876543210",
        courseTypePreference: "one-to-one",
        preferredTimeSlots: ["08-09", "13-14", "21-22"],
        examCategory: "NEET",
        educatorId: courseContext.educatorId,
        courseId: courseContext.courseId,
        website: "",
      })
    );
  });

  it("disables the submit button while submitting and ignores repeat clicks", async () => {
    let resolveRequest: (value: unknown) => void = () => {};
    vi.mocked(submitDemoRequest).mockImplementation(
      () => new Promise((resolve) => { resolveRequest = resolve; })
    );
    const user = userEvent.setup();
    render(<DemoRequestModal isOpen onClose={() => {}} context={courseContext} />);
    await fillValidForm(user);
    await user.click(screen.getByRole("button", { name: "Request Free Demo" }));

    const submitting = await screen.findByRole("button", { name: /Submitting/ });
    expect(submitting).toBeDisabled();
    await user.click(submitting);
    expect(submitDemoRequest).toHaveBeenCalledTimes(1);

    resolveRequest({ success: true });
    await waitFor(() => expect(screen.getByText(SUCCESS)).toBeInTheDocument());
  });

  it("shows the server's duplicate notice", async () => {
    vi.mocked(submitDemoRequest).mockRejectedValue({
      response: { status: 409, data: { message: "We have already received your demo request for this educator today." } },
    });
    const user = userEvent.setup();
    render(<DemoRequestModal isOpen onClose={() => {}} context={courseContext} />);
    await fillValidForm(user);
    await user.click(screen.getByRole("button", { name: "Request Free Demo" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("already received your demo request");
    expect(screen.queryByText(SUCCESS)).not.toBeInTheDocument();
  });

  it("does not ask for the exam when only one category exists", () => {
    render(
      <DemoRequestModal
        isOpen
        onClose={() => {}}
        context={{ educatorId: "64b000000000000000000001", educatorName: "HP Sir", examCategories: ["NEET"] }}
      />
    );
    expect(screen.queryByText(/Exam Preparing For/)).not.toBeInTheDocument();
    expect(screen.getAllByRole("radio").every((r) => r.getAttribute("aria-checked") === "false")).toBe(true);
  });

  it("closes on Escape", async () => {
    const onClose = vi.fn();
    const user = userEvent.setup();
    render(<DemoRequestModal isOpen onClose={onClose} context={courseContext} />);
    await user.keyboard("{Escape}");
    expect(onClose).toHaveBeenCalled();
  });
});
