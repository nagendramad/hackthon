package com.sentinel.memory.ui.chat

import androidx.lifecycle.ViewModel
import androidx.lifecycle.ViewModelProvider
import com.sentinel.memory.data.RetrofitClient
import com.sentinel.memory.repository.SentinelRepository

class ChatViewModelFactory : ViewModelProvider.Factory {
    override fun <T : ViewModel> create(modelClass: Class<T>): T {
        val repository = SentinelRepository(RetrofitClient.api)
        return ChatViewModel(repository) as T
    }
}
