import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import {
  FirebaseAuthTypes,
  getAuth,
  getIdToken,
  signOut,
} from "@react-native-firebase/auth";
import { getBackendMode } from "../config";
import { signOutDeadCloudSession, validateEmulatorSession } from "../session";

jest.mock("@react-native-firebase/auth", () => ({
  getAuth: jest.fn(),
  getIdToken: jest.fn(),
  signOut: jest.fn(),
}));

jest.mock("../config", () => ({
  getBackendMode: jest.fn(),
}));

const mockedGetIdToken = jest.mocked(getIdToken);
const mockedGetAuth = jest.mocked(getAuth);
const mockedSignOut = jest.mocked(signOut);
const mockedGetBackendMode = jest.mocked(getBackendMode);

const user = { uid: "user-1" } as FirebaseAuthTypes.User;

const authError = (code: string): Error =>
  Object.assign(new Error(`[${code}]`), { code });

describe("validateEmulatorSession", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockedGetBackendMode.mockReturnValue("emulator");
    mockedGetIdToken.mockResolvedValue("token");
  });

  it("skips the check outside emulator mode", async () => {
    mockedGetBackendMode.mockReturnValue("cloud");

    await expect(validateEmulatorSession(user)).resolves.toBe(true);
    expect(mockedGetIdToken).not.toHaveBeenCalled();
  });

  it("keeps a session whose token refreshes", async () => {
    await expect(validateEmulatorSession(user)).resolves.toBe(true);
    expect(mockedGetIdToken).toHaveBeenCalledWith(user, true);
  });

  it.each([
    "auth/user-not-found",
    "auth/user-disabled",
    "auth/user-token-expired",
    "auth/invalid-user-token",
    // iOS reports the wiped emulator's INVALID_REFRESH_TOKEN this way.
    "auth/internal-error",
  ])("treats %s as a dead session", async (code) => {
    mockedGetIdToken.mockRejectedValue(authError(code));

    await expect(validateEmulatorSession(user)).resolves.toBe(false);
  });

  it("treats an error without a code as a dead session", async () => {
    mockedGetIdToken.mockRejectedValue(new Error("boom"));

    await expect(validateEmulatorSession(user)).resolves.toBe(false);
  });

  it.each([
    ["a string", "INVALID_REFRESH_TOKEN"],
    ["null", null],
  ])("treats a rejection with %s as a dead session", async (_label, reason) => {
    mockedGetIdToken.mockRejectedValue(reason);

    await expect(validateEmulatorSession(user)).resolves.toBe(false);
  });

  it("rethrows a network failure", async () => {
    const error = authError("auth/network-request-failed");
    mockedGetIdToken.mockRejectedValue(error);

    await expect(validateEmulatorSession(user)).rejects.toBe(error);
  });
});

describe("signOutDeadCloudSession", () => {
  const authWithUser = (
    currentUser: FirebaseAuthTypes.User | null,
  ): FirebaseAuthTypes.Module => ({ currentUser }) as FirebaseAuthTypes.Module;

  beforeEach(() => {
    jest.clearAllMocks();
    mockedGetBackendMode.mockReturnValue("cloud");
    mockedGetIdToken.mockResolvedValue("token");
    mockedGetAuth.mockReturnValue(authWithUser(user));
    mockedSignOut.mockResolvedValue();
  });

  it("skips the check in emulator mode", async () => {
    mockedGetBackendMode.mockReturnValue("emulator");

    await signOutDeadCloudSession(user);

    expect(mockedGetIdToken).not.toHaveBeenCalled();
  });

  it("keeps a session whose token refreshes", async () => {
    await signOutDeadCloudSession(user);

    expect(mockedGetIdToken).toHaveBeenCalledWith(user, true);
    expect(mockedSignOut).not.toHaveBeenCalled();
  });

  it.each([
    "auth/user-not-found",
    "auth/user-disabled",
    "auth/user-token-expired",
    "auth/invalid-user-token",
  ])("signs out on %s", async (code) => {
    mockedGetIdToken.mockRejectedValue(authError(code));

    await signOutDeadCloudSession(user);

    expect(mockedSignOut).toHaveBeenCalledTimes(1);
  });

  it.each([
    "auth/network-request-failed",
    "auth/internal-error",
    "auth/too-many-requests",
  ])("keeps the session on %s", async (code) => {
    mockedGetIdToken.mockRejectedValue(authError(code));

    await signOutDeadCloudSession(user);

    expect(mockedSignOut).not.toHaveBeenCalled();
  });

  it.each([
    ["nobody is signed in", null],
    ["another user signed in", { uid: "user-2" } as FirebaseAuthTypes.User],
  ])("does not sign out when %s by then", async (_label, currentUser) => {
    mockedGetIdToken.mockRejectedValue(authError("auth/user-disabled"));
    mockedGetAuth.mockReturnValue(authWithUser(currentUser));

    await signOutDeadCloudSession(user);

    expect(mockedSignOut).not.toHaveBeenCalled();
  });

  it("ignores the SDK having signed out first", async () => {
    mockedGetIdToken.mockRejectedValue(authError("auth/user-disabled"));
    mockedSignOut.mockRejectedValue(authError("auth/no-current-user"));

    await expect(signOutDeadCloudSession(user)).resolves.not.toThrow();
  });

  it("rethrows any other sign-out failure", async () => {
    const error = authError("auth/internal-error");
    mockedGetIdToken.mockRejectedValue(authError("auth/user-disabled"));
    mockedSignOut.mockRejectedValue(error);

    await expect(signOutDeadCloudSession(user)).rejects.toBe(error);
  });
});
