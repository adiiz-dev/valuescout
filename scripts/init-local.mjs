import { existsSync,writeFileSync } from 'node:fs'
if (!existsSync('data/universe.json')) {
  writeFileSync('data/universe.json','[]\n',{flag:'wx'})
  console.log('Market inputs are absent. Opening the local setup screen. See data/README.md.')
}
if (!existsSync('data/listings.json')) writeFileSync('data/listings.json','[]\n',{flag:'wx'})
