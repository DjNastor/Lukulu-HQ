package com.example.ai

import kotlin.math.abs
import kotlin.math.sqrt

object SemanticVectorEngine {
    private const val DIM = 96

    private val domainSynonyms: Map<String, List<String>> = mapOf(
        "afrotech" to listOf("afro", "tech", "electronic", "synth", "driving", "club", "beatport", "retro"),
        "afrohouse" to listOf("afro", "house", "groove", "percussion", "soulful", "traxsource", "durban"),
        "amapiano" to listOf("piano", "log", "drum", "shaker", "mzansi", "jhb", "dance"),
        "gqom" to listOf("gqom", "durban", "heavy", "bass", "126", "150", "mahhala", "edurban"),
        "uplifting" to listOf("bright", "positive", "lifestyle", "summer", "warm", "anthem", "energy"),
        "commercial" to listOf("ad", "brand", "sync", "jingle", "campaign", "expand", "hollard", "fnb", "spar", "hollywoodbets"),
        "pro" to listOf("samro", "capasso", "sampra", "sheer", "downtown", "splits", "rights", "isrc", "upc", "royalty"),
        "overdue" to listOf("urgent", "expired", "due", "pending", "missing", "blocked", "follow", "nudge"),
        "curator" to listOf("dj", "radio", "playlist", "spotify", "promo", "accepted", "friend")
    )

    fun embedText(text: String): FloatArray {
        val vec = FloatArray(DIM)
        val normalized = text.lowercase().replace(Regex("[^a-z0-9\\s]"), " ")
        val tokens = normalized.split(Regex("\\s+")).filter { it.length >= 2 }
        if (tokens.isEmpty()) return vec

        for (token in tokens) {
            addFeature(vec, "w:$token", 1.5f)
            // Expand domain concepts so semantic intent bridges different wording
            for ((cluster, words) in domainSynonyms) {
                if (token == cluster || words.any { token.contains(it) }) {
                    addFeature(vec, "c:$cluster", 1.15f)
                }
            }
            if (token.length >= 3) {
                for (i in 0..(token.length - 3)) {
                    addFeature(vec, "g:${token.substring(i, i + 3)}", 0.45f)
                }
            }
        }
        return l2Normalize(vec)
    }

    fun cosineSimilarity(a: FloatArray, b: FloatArray): Float {
        if (a.size != b.size) return 0f
        var dot = 0f
        var na = 0f
        var nb = 0f
        for (i in a.indices) {
            dot += a[i] * b[i]
            na += a[i] * a[i]
            nb += b[i] * b[i]
        }
        val denom = sqrt(na) * sqrt(nb)
        return if (denom > 1e-6f) (dot / denom).coerceIn(0f, 1f) else 0f
    }

    fun encodeToCsv(vec: FloatArray): String =
        vec.joinToString(",") { "%.4f".format(it) }

    fun decodeFromCsv(csv: String): FloatArray {
        if (csv.isBlank()) return FloatArray(DIM)
        val parts = csv.split(",")
        val out = FloatArray(DIM)
        for (i in 0 until minOf(DIM, parts.size)) {
            out[i] = parts[i].toFloatOrNull() ?: 0f
        }
        return out
    }

    private fun addFeature(vec: FloatArray, key: String, weight: Float) {
        val h1 = abs(key.hashCode())
        val h2 = abs((key.reversed() + "#").hashCode())
        val idx1 = h1 % DIM
        val idx2 = h2 % DIM
        val sign = if ((h1 ushr 3) % 2 == 0) 1f else -1f
        vec[idx1] += weight * sign
        vec[idx2] += weight * 0.5f * (-sign)
    }

    private fun l2Normalize(vec: FloatArray): FloatArray {
        var sumSq = 0f
        for (v in vec) sumSq += v * v
        val norm = sqrt(sumSq)
        if (norm > 1e-6f) {
            for (i in vec.indices) vec[i] = vec[i] / norm
        }
        return vec
    }
}
