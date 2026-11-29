import { runCollection } from './collection-run.tsx'

runCollection(process.argv.slice(2), new Date(), '/issues').catch((error) => {
  // These are mostly typos at the command line, where a stack trace only buries the message.
  console.error(error.message)
  process.exitCode = 1
})
