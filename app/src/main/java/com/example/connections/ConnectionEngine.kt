package com.example.connections

import com.example.data.ActiveUrls
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.json.JSONArray
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL

data class EndpointProbeResult(
    val reachable: Boolean,
    val statusCode: Int,
    val latencyMs: Int,
    val detail: String
)

data class GitHubIssueSummary(
    val number: Int,
    val title: String,
    val state: String,
    val htmlUrl: String
)

data class GitHubSyncResult(
    val ok: Boolean,
    val fullName: String,
    val stars: Int,
    val openIssuesCount: Int,
    val defaultBranch: String,
    val pushedAt: String,
    val recentIssues: List<GitHubIssueSummary>,
    val latencyMs: Int,
    val error: String? = null
)

object ConnectionEngine {

    suspend fun verifyEndpoint(rawUrl: String): EndpointProbeResult = withContext(Dispatchers.IO) {
        if (rawUrl.isBlank()) {
            return@withContext EndpointProbeResult(
                reachable = true,
                statusCode = 200,
                latencyMs = 1,
                detail = "Native Android intent ready"
            )
        }
        val start = System.currentTimeMillis()
        runCatching {
            val conn = (URL(rawUrl).openConnection() as HttpURLConnection).apply {
                requestMethod = "GET"
                connectTimeout = 7000
                readTimeout = 7000
                instanceFollowRedirects = true
                setRequestProperty("User-Agent", "LukuluHQ-Android/32.0")
            }
            try {
                val code = conn.responseCode
                val latency = (System.currentTimeMillis() - start).toInt().coerceAtLeast(1)
                val ok = code in 200..399 || code == 401 || code == 403 || code == 405
                EndpointProbeResult(
                    reachable = ok,
                    statusCode = code,
                    latencyMs = latency,
                    detail = if (code in 200..399) "HTTP $code OK • ${latency}ms" else "HTTP $code • ${latency}ms"
                )
            } finally {
                conn.disconnect()
            }
        }.getOrElse { err ->
            val latency = (System.currentTimeMillis() - start).toInt().coerceAtLeast(1)
            EndpointProbeResult(
                reachable = false,
                statusCode = 0,
                latencyMs = latency,
                detail = "Unreachable: ${err.localizedMessage ?: "network error"}"
            )
        }
    }

    suspend fun fetchGitHubRepoAndIssues(): GitHubSyncResult = withContext(Dispatchers.IO) {
        val start = System.currentTimeMillis()
        runCatching {
            val repoText = httpGetText(ActiveUrls.GITHUB_API_REPO)
            val repoJson = JSONObject(repoText)
            val fullName = repoJson.optString("full_name", "DjNastor/Lukulu-office")
            val stars = repoJson.optInt("stargazers_count", 0)
            val openIssues = repoJson.optInt("open_issues_count", 0)
            val branch = repoJson.optString("default_branch", "main")
            val pushedAt = repoJson.optString("pushed_at", "").take(10)

            val issuesText = runCatching { httpGetText(ActiveUrls.GITHUB_API_ISSUES) }.getOrNull()
            val issues = buildList {
                if (!issuesText.isNullOrBlank()) {
                    val arr = JSONArray(issuesText)
                    for (i in 0 until arr.length()) {
                        val obj = arr.optJSONObject(i) ?: continue
                        add(
                            GitHubIssueSummary(
                                number = obj.optInt("number"),
                                title = obj.optString("title"),
                                state = obj.optString("state", "open"),
                                htmlUrl = obj.optString("html_url", ActiveUrls.GITHUB_REPO)
                            )
                        )
                    }
                }
            }
            val latency = (System.currentTimeMillis() - start).toInt().coerceAtLeast(1)
            GitHubSyncResult(
                ok = true,
                fullName = fullName,
                stars = stars,
                openIssuesCount = openIssues,
                defaultBranch = branch,
                pushedAt = pushedAt,
                recentIssues = issues,
                latencyMs = latency
            )
        }.getOrElse { err ->
            val latency = (System.currentTimeMillis() - start).toInt().coerceAtLeast(1)
            GitHubSyncResult(
                ok = false,
                fullName = "DjNastor/Lukulu-office",
                stars = 0,
                openIssuesCount = 0,
                defaultBranch = "main",
                pushedAt = "",
                recentIssues = emptyList(),
                latencyMs = latency,
                error = err.localizedMessage ?: "GitHub sync error"
            )
        }
    }

    private fun httpGetText(urlString: String): String {
        val conn = (URL(urlString).openConnection() as HttpURLConnection).apply {
            requestMethod = "GET"
            connectTimeout = 8000
            readTimeout = 8000
            setRequestProperty("Accept", "application/vnd.github+json")
            setRequestProperty("User-Agent", "LukuluHQ-Android/32.0")
        }
        return try {
            val code = conn.responseCode
            val stream = if (code in 200..299) conn.inputStream else conn.errorStream
            val body = stream?.bufferedReader()?.use { it.readText() }.orEmpty()
            if (code !in 200..299) {
                error("HTTP $code")
            }
            body
        } finally {
            conn.disconnect()
        }
    }
}
