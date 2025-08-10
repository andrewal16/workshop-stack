import { describe, expect, it, beforeEach } from "vitest";
import { Cl } from "@stacks/transactions";

const accounts = simnet.getAccounts();
const teacher = accounts.get("deployer")!;
const student1 = accounts.get("wallet_1")!;
const student2 = accounts.get("wallet_2")!;
const student3 = accounts.get("wallet_3")!;
const candidate1 = accounts.get("wallet_4")!;
const candidate2 = accounts.get("wallet_5")!;

describe("Classroom Voting System Tests", () => {
  beforeEach(() => {
    // Mint tokens untuk students agar bisa register
    simnet.callPublicFn(
      "simple-token",
      "mint",
      [Cl.uint(1000000), Cl.principal(student1)],
      teacher
    );
    simnet.callPublicFn(
      "simple-token",
      "mint",
      [Cl.uint(1000000), Cl.principal(student2)],
      teacher
    );
    simnet.callPublicFn(
      "simple-token",
      "mint",
      [Cl.uint(1000000), Cl.principal(student3)],
      teacher
    );
    simnet.callPublicFn(
      "simple-token",
      "mint",
      [Cl.uint(1000000), Cl.principal(candidate1)],
      teacher
    );
    simnet.callPublicFn(
      "simple-token",
      "mint",
      [Cl.uint(1000000), Cl.principal(candidate2)],
      teacher
    );
  });

  describe("Setup and Registration", () => {
    it("should allow teacher to set voting period", () => {
      const startBlock = simnet.blockHeight + 10;
      const endBlock = simnet.blockHeight + 100;

      const result = simnet.callPublicFn(
        "classroom-voting",
        "set-voting-period",
        [Cl.uint(startBlock), Cl.uint(endBlock)],
        teacher
      );

      expect(result.result).toBeOk(Cl.bool(true));
    });

    it("should not allow non-teacher to set voting period", () => {
      const startBlock = simnet.blockHeight + 10;
      const endBlock = simnet.blockHeight + 100;

      const result = simnet.callPublicFn(
        "classroom-voting",
        "set-voting-period",
        [Cl.uint(startBlock), Cl.uint(endBlock)],
        student1
      );

      expect(result.result).toBeErr(Cl.uint(200)); // err-owner-only
    });

    it("should allow students with BBY tokens to register", () => {
      const result = simnet.callPublicFn(
        "classroom-voting",
        "register-student",
        [],
        student1
      );

      expect(result.result).toBeOk(Cl.bool(true));

      // Check if registered
      const isRegistered = simnet.callReadOnlyFn(
        "classroom-voting",
        "is-registered",
        [Cl.principal(student1)],
        student1
      );

      expect(isRegistered.result).toBeOk(Cl.bool(true));
    });

    it("should not allow double registration", () => {
      // First registration
      simnet.callPublicFn("classroom-voting", "register-student", [], student1);

      // Try to register again
      const result = simnet.callPublicFn(
        "classroom-voting",
        "register-student",
        [],
        student1
      );

      expect(result.result).toBeErr(Cl.uint(202)); // err-already-registered
    });

    it("should not allow registration without BBY tokens", () => {
      const poorStudent = accounts.get("wallet_6")!;

      const result = simnet.callPublicFn(
        "classroom-voting",
        "register-student",
        [],
        poorStudent
      );

      expect(result.result).toBeErr(Cl.uint(209)); // err-insufficient-balance
    });
  });

  describe("Candidate Registration", () => {
    beforeEach(() => {
      // Register candidates as students first
      simnet.callPublicFn(
        "classroom-voting",
        "register-student",
        [],
        candidate1
      );
      simnet.callPublicFn(
        "classroom-voting",
        "register-student",
        [],
        candidate2
      );
    });

    it("should allow registered students to become candidates", () => {
      const result = simnet.callPublicFn(
        "classroom-voting",
        "add-candidate",
        [
          Cl.principal(candidate1),
          Cl.stringAscii("Budi Santoso"),
          Cl.stringAscii("XII-IPA-1"),
        ],
        teacher
      );

      expect(result.result).toBeOk(Cl.bool(true));

      // Check candidate info
      const candidateInfo = simnet.callReadOnlyFn(
        "classroom-voting",
        "get-candidate-info",
        [Cl.principal(candidate1)],
        teacher
      );

      expect(candidateInfo.result).toBeOk();
    });

    it("should not allow unregistered students to become candidates", () => {
      const unregistered = accounts.get("wallet_7")!;

      const result = simnet.callPublicFn(
        "classroom-voting",
        "add-candidate",
        [
          Cl.principal(unregistered),
          Cl.stringAscii("Unknown"),
          Cl.stringAscii("XII-IPA-2"),
        ],
        teacher
      );

      expect(result.result).toBeErr(Cl.uint(201)); // err-not-registered
    });

    it("should track candidate count correctly", () => {
      // Add first candidate
      simnet.callPublicFn(
        "classroom-voting",
        "add-candidate",
        [
          Cl.principal(candidate1),
          Cl.stringAscii("Budi Santoso"),
          Cl.stringAscii("XII-IPA-1"),
        ],
        teacher
      );

      // Add second candidate
      simnet.callPublicFn(
        "classroom-voting",
        "add-candidate",
        [
          Cl.principal(candidate2),
          Cl.stringAscii("Siti Nurhaliza"),
          Cl.stringAscii("XII-IPA-2"),
        ],
        teacher
      );

      const count = simnet.callReadOnlyFn(
        "classroom-voting",
        "get-candidates-count",
        [],
        teacher
      );

      expect(count.result).toBeOk(Cl.uint(2));
    });
  });

  describe("Voting Process", () => {
    beforeEach(() => {
      // Setup voting period
      const startBlock = simnet.blockHeight + 1;
      const endBlock = simnet.blockHeight + 50;
      simnet.callPublicFn(
        "classroom-voting",
        "set-voting-period",
        [Cl.uint(startBlock), Cl.uint(endBlock)],
        teacher
      );

      // Register students
      simnet.callPublicFn("classroom-voting", "register-student", [], student1);
      simnet.callPublicFn("classroom-voting", "register-student", [], student2);
      simnet.callPublicFn("classroom-voting", "register-student", [], student3);
      simnet.callPublicFn(
        "classroom-voting",
        "register-student",
        [],
        candidate1
      );
      simnet.callPublicFn(
        "classroom-voting",
        "register-student",
        [],
        candidate2
      );

      // Add candidates
      simnet.callPublicFn(
        "classroom-voting",
        "add-candidate",
        [
          Cl.principal(candidate1),
          Cl.stringAscii("Budi Santoso"),
          Cl.stringAscii("XII-IPA-1"),
        ],
        teacher
      );
      simnet.callPublicFn(
        "classroom-voting",
        "add-candidate",
        [
          Cl.principal(candidate2),
          Cl.stringAscii("Siti Nurhaliza"),
          Cl.stringAscii("XII-IPA-2"),
        ],
        teacher
      );

      // Mine blocks to reach voting period
      simnet.mineEmptyBlocks(2);
    });

    it("should allow registered students to vote", () => {
      const result = simnet.callPublicFn(
        "classroom-voting",
        "vote",
        [Cl.principal(candidate1)],
        student1
      );

      expect(result.result).toBeOk(Cl.bool(true));

      // Check if vote was recorded
      const hasVoted = simnet.callReadOnlyFn(
        "classroom-voting",
        "has-student-voted",
        [Cl.principal(student1)],
        student1
      );

      expect(hasVoted.result).toBeOk(Cl.bool(true));
    });

    it("should not allow double voting", () => {
      // First vote
      simnet.callPublicFn(
        "classroom-voting",
        "vote",
        [Cl.principal(candidate1)],
        student1
      );

      // Try to vote again
      const result = simnet.callPublicFn(
        "classroom-voting",
        "vote",
        [Cl.principal(candidate2)],
        student1
      );

      expect(result.result).toBeErr(Cl.uint(203)); // err-already-voted
    });

    it("should not allow unregistered students to vote", () => {
      const unregistered = accounts.get("wallet_8")!;

      const result = simnet.callPublicFn(
        "classroom-voting",
        "vote",
        [Cl.principal(candidate1)],
        unregistered
      );

      expect(result.result).toBeErr(Cl.uint(201)); // err-not-registered
    });

    it("should not allow voting for non-candidates", () => {
      const result = simnet.callPublicFn(
        "classroom-voting",
        "vote",
        [Cl.principal(student3)], // Not a candidate
        student1
      );

      expect(result.result).toBeErr(Cl.uint(206)); // err-invalid-candidate
    });

    it("should update vote counts correctly", () => {
      // Students vote
      simnet.callPublicFn(
        "classroom-voting",
        "vote",
        [Cl.principal(candidate1)],
        student1
      );
      simnet.callPublicFn(
        "classroom-voting",
        "vote",
        [Cl.principal(candidate1)],
        student2
      );
      simnet.callPublicFn(
        "classroom-voting",
        "vote",
        [Cl.principal(candidate2)],
        student3
      );

      // Check candidate1 votes (should be 2)
      const candidate1Info = simnet.callReadOnlyFn(
        "classroom-voting",
        "get-candidate-info",
        [Cl.principal(candidate1)],
        teacher
      );

      const info1 = candidate1Info.result.value as any;
      expect(info1.data["vote-count"]).toEqual(Cl.uint(2));

      // Check candidate2 votes (should be 1)
      const candidate2Info = simnet.callReadOnlyFn(
        "classroom-voting",
        "get-candidate-info",
        [Cl.principal(candidate2)],
        teacher
      );

      const info2 = candidate2Info.result.value as any;
      expect(info2.data["vote-count"]).toEqual(Cl.uint(1));
    });
  });

  describe("Results and Winner Announcement", () => {
    beforeEach(() => {
      // Setup complete voting scenario
      const startBlock = simnet.blockHeight + 1;
      const endBlock = simnet.blockHeight + 10;
      simnet.callPublicFn(
        "classroom-voting",
        "set-voting-period",
        [Cl.uint(startBlock), Cl.uint(endBlock)],
        teacher
      );

      // Register and setup candidates
      simnet.callPublicFn("classroom-voting", "register-student", [], student1);
      simnet.callPublicFn("classroom-voting", "register-student", [], student2);
      simnet.callPublicFn("classroom-voting", "register-student", [], student3);
      simnet.callPublicFn(
        "classroom-voting",
        "register-student",
        [],
        candidate1
      );
      simnet.callPublicFn(
        "classroom-voting",
        "register-student",
        [],
        candidate2
      );

      simnet.callPublicFn(
        "classroom-voting",
        "add-candidate",
        [
          Cl.principal(candidate1),
          Cl.stringAscii("Budi Santoso"),
          Cl.stringAscii("XII-IPA-1"),
        ],
        teacher
      );
      simnet.callPublicFn(
        "classroom-voting",
        "add-candidate",
        [
          Cl.principal(candidate2),
          Cl.stringAscii("Siti Nurhaliza"),
          Cl.stringAscii("XII-IPA-2"),
        ],
        teacher
      );

      // Start voting
      simnet.mineEmptyBlocks(2);

      // Cast votes (candidate1 gets 2 votes, candidate2 gets 1)
      simnet.callPublicFn(
        "classroom-voting",
        "vote",
        [Cl.principal(candidate1)],
        student1
      );
      simnet.callPublicFn(
        "classroom-voting",
        "vote",
        [Cl.principal(candidate1)],
        student2
      );
      simnet.callPublicFn(
        "classroom-voting",
        "vote",
        [Cl.principal(candidate2)],
        student3
      );
    });

    it("should not allow getting winner before voting ends", () => {
      const result = simnet.callReadOnlyFn(
        "classroom-voting",
        "get-winner",
        [],
        teacher
      );

      expect(result.result).toBeErr(Cl.uint(204)); // err-voting-not-started
    });

    it("should return correct winner after voting ends", () => {
      // Mine blocks to pass voting period
      simnet.mineEmptyBlocks(15);

      const result = simnet.callReadOnlyFn(
        "classroom-voting",
        "get-winner",
        [],
        teacher
      );

      expect(result.result).toBeOk(Cl.principal(candidate1));
    });

    it("should allow teacher to announce winner", () => {
      // Mine blocks to pass voting period
      simnet.mineEmptyBlocks(15);

      const result = simnet.callPublicFn(
        "classroom-voting",
        "announce-winner",
        [],
        teacher
      );

      expect(result.result).toBeOk(Cl.principal(candidate1));

      // Check status
      const status = simnet.callReadOnlyFn(
        "classroom-voting",
        "get-voting-status",
        [],
        teacher
      );

      const statusData = status.result.value as any;
      expect(statusData.data["winner-announced"]).toEqual(Cl.bool(true));
    });

    it("should not allow students to announce winner", () => {
      simnet.mineEmptyBlocks(15);

      const result = simnet.callPublicFn(
        "classroom-voting",
        "announce-winner",
        [],
        student1
      );

      expect(result.result).toBeErr(Cl.uint(200)); // err-owner-only
    });
  });

  describe("Status and Query Functions", () => {
    it("should return correct voting status", () => {
      const startBlock = simnet.blockHeight + 10;
      const endBlock = simnet.blockHeight + 100;

      simnet.callPublicFn(
        "classroom-voting",
        "set-voting-period",
        [Cl.uint(startBlock), Cl.uint(endBlock)],
        teacher
      );

      const status = simnet.callReadOnlyFn(
        "classroom-voting",
        "get-voting-status",
        [],
        teacher
      );

      const statusData = status.result.value as any;
      expect(statusData.data["start-block"]).toEqual(Cl.uint(startBlock));
      expect(statusData.data["end-block"]).toEqual(Cl.uint(endBlock));
      expect(statusData.data["winner-announced"]).toEqual(Cl.bool(false));
    });

    it("should track vote details correctly", () => {
      // Setup voting
      const startBlock = simnet.blockHeight + 1;
      const endBlock = simnet.blockHeight + 50;
      simnet.callPublicFn(
        "classroom-voting",
        "set-voting-period",
        [Cl.uint(startBlock), Cl.uint(endBlock)],
        teacher
      );

      simnet.callPublicFn("classroom-voting", "register-student", [], student1);
      simnet.callPublicFn(
        "classroom-voting",
        "register-student",
        [],
        candidate1
      );

      simnet.callPublicFn(
        "classroom-voting",
        "add-candidate",
        [
          Cl.principal(candidate1),
          Cl.stringAscii("Budi"),
          Cl.stringAscii("XII"),
        ],
        teacher
      );

      simnet.mineEmptyBlocks(2);

      // Cast vote
      simnet.callPublicFn(
        "classroom-voting",
        "vote",
        [Cl.principal(candidate1)],
        student1
      );

      // Check vote details
      const voteDetails = simnet.callReadOnlyFn(
        "classroom-voting",
        "get-vote-details",
        [Cl.uint(0)], // First vote
        teacher
      );

      const details = voteDetails.result.value as any;
      expect(details.data["voter"]).toEqual(Cl.principal(student1));
      expect(details.data["candidate"]).toEqual(Cl.principal(candidate1));
    });
  });
});
