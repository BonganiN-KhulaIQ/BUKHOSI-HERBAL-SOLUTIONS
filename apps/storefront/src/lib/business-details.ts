/**
 * Details the owner will supply later. Leave a value empty and the site shows
 * a neutral "coming soon" message (return policy) or shows nothing (company
 * registration). Edit this file only with owner-supplied text; the return
 * policy should have legal review before it is published.
 */
export const BUSINESS_DETAILS = {
  /** Company registration number, for example "2020/123456/07". Shown in the footer once set. */
  registrationNumber: "",
  /**
   * Return policy, one paragraph per array item. Empty = "coming soon" message.
   */
  returnPolicyParagraphs: [] as string[],
}
