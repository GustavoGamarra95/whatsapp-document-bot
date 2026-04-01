import crypto from "crypto"
import fs from "fs"

export function fileHash(file){

    const data = fs.readFileSync(file)

    return crypto
        .createHash("sha256")
        .update(data)
        .digest("hex")

}