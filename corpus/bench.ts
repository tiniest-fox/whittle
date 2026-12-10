/**
 * Runs whittle over the corpus with no cache and prints how long it took: the benchmark for
 * speed work. Profile it with `node --cpu-prof corpus/bench.ts`.
 */
import { run } from "../src/index.ts"
import { corpusConfig, corpusScope } from "./corpus.ts"

const config = await corpusConfig()
const started = performance.now()
const { results } = await run(config, { scope: corpusScope(config), cache: false })
const seconds = (performance.now() - started) / 1000
process.stdout.write(
  `${results.length} mutations in ${seconds.toFixed(1)}s, ${((seconds * 1000) / results.length).toFixed(0)}ms each\n`,
)
