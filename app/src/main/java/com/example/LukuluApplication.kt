package com.example

import android.app.Application
import com.example.ai.LukuluAiService
import com.example.cloud.FirestoreSyncRepository
import com.example.data.LukuluDatabase
import com.example.data.LukuluRepository
import com.example.security.VaultCryptoManager

class LukuluApplication : Application() {
    val database: LukuluDatabase by lazy { LukuluDatabase.getInstance(this) }
    val repository: LukuluRepository by lazy { LukuluRepository(this, database) }
    val cloudRepository: FirestoreSyncRepository by lazy { FirestoreSyncRepository(this) }
    val aiService: LukuluAiService by lazy { LukuluAiService() }
    val vaultCryptoManager: VaultCryptoManager by lazy { VaultCryptoManager() }
}
