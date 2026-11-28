import { z } from 'zod'

export const ID_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
export const PROTOCOL_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*(?:\/[a-z0-9]+(?:-[a-z0-9]+)*){1,2}$/
export const ENDPOINT_RE = /^(?:(?:in|out):)?[a-z0-9]+(?:-[a-z0-9]+)*$/

/** Lowercase kebab-case ASCII, unique across every entity kind. */
export const Id = z.string().regex(ID_RE, { error: 'ids are lowercase kebab-case ASCII' })

/** 'libero/spatial', 'simplerenv/google-vm' */
export const ProtocolId = z.string().regex(PROTOCOL_RE, { error: 'protocol ids look like benchmark/protocol' })

/** Component id, or an io pseudo-node: 'in:rgb', 'out:action-chunk'. */
export const Endpoint = z.string().regex(ENDPOINT_RE, { error: 'edge endpoints are component ids, in:<modality> or out:<output>' })

/** YYYY-MM or YYYY-MM-DD. */
export const IsoDate = z
  .string()
  .regex(/^\d{4}-(0[1-9]|1[0-2])(-(0[1-9]|[12]\d|3[01]))?$/, { error: 'dates are YYYY-MM or YYYY-MM-DD' })

/** YYYY-MM-DD only. */
export const FullDate = z
  .string()
  .regex(/^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/, { error: 'dates are YYYY-MM-DD' })

export const Url = z.url()

export const wordCount = (s: string): number => s.trim().split(/\s+/).filter(Boolean).length

/** Plain text: no markdown headings, bounded length. */
export const plainText = (maxWordsAllowed?: number) =>
  z
    .string()
    .min(1)
    .refine((s) => !/^\s*#/m.test(s), { error: 'plain text only: no markdown headings' })
    .refine((s) => maxWordsAllowed === undefined || wordCount(s) <= maxWordsAllowed, {
      error: `at most ${maxWordsAllowed} words`,
    })
