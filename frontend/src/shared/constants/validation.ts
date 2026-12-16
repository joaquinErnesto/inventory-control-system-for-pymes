/**
 * Backend mirror: `UserCreate`, `UserPasswordUpdate` and `OwnPasswordUpdate`
 * all require at least eight characters. Shared so the profile and the users
 * feature validate the same contract without importing each other.
 */
export const PASSWORD_MIN_LENGTH = 8
