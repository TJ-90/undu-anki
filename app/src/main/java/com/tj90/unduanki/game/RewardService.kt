package com.tj90.unduanki.game

/** Pure rule: the caller must apply the result in the same durable transaction. */
object RewardService {
    const val COMPLETION_STARS = 10
    const val MAX_COLLECTED_STARS = 20

    fun reward(won: Boolean, practice: Boolean, collectedStars: Int): Int? {
        if (!won || practice || collectedStars < 0) return null
        return COMPLETION_STARS + collectedStars.coerceAtMost(MAX_COLLECTED_STARS)
    }
}
