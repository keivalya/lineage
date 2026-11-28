import { defineFoundation, reported, src } from '@/schema/define'

export default defineFoundation({
  id: "backprop-1986",
  name: "Backpropagation",
  aliases: ["Back-propagation", "Rumelhart Hinton Williams"],
  org: ["uc-san-diego", "cmu"],
  family: "architecture",
  historical: true,
  summary: "Influential 1986 work on learning internal representations by propagating output errors backward through layered networks.",
  date: reported("1986-10-09", src("rumelhart1986backprop", "Journal publication date")),
  links: { paper: "https://doi.org/10.1038/323533a0" },
  lastVerified: '2026-11-28',
})
