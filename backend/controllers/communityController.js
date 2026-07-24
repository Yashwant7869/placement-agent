const CommunityPost = require('../models/Community');
const User = require('../models/User');

// @desc    Get all community posts
// @route   GET /api/community
exports.getPosts = async (req, res, next) => {
  try {
    const { type, tag, search, page = 1, limit = 20, sortBy = 'createdAt' } = req.query;
    
    const query = {};
    if (type) query.type = type;
    if (tag) query.tags = { $in: [tag] };
    if (search) {
      query.$text = { $search: search };
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const sortOptions = {};
    sortOptions[sortBy] = -1;

    // Pinned posts first
    const [posts, total] = await Promise.all([
      CommunityPost.find(query)
        .populate('author', 'name college branch avatar')
        .sort({ isPinned: -1, ...sortOptions })
        .skip(skip)
        .limit(parseInt(limit)),
      CommunityPost.countDocuments(query)
    ]);

    // Add vote info if user is authenticated
    let postsWithVoteInfo = posts;
    if (req.user) {
      postsWithVoteInfo = posts.map(post => {
        const postObj = post.toObject();
        postObj.userVote = post.upvotes.includes(req.user.id) ? 'up' : 
                          post.downvotes.includes(req.user.id) ? 'down' : null;
        return postObj;
      });
    }

    res.status(200).json({
      success: true,
      data: postsWithVoteInfo,
      pagination: { total, page: parseInt(page), pages: Math.ceil(total / parseInt(limit)) }
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get single post
// @route   GET /api/community/:id
exports.getPost = async (req, res, next) => {
  try {
    const post = await CommunityPost.findById(req.params.id)
      .populate('author', 'name college branch avatar')
      .populate('comments.author', 'name college branch avatar');

    if (!post) {
      return res.status(404).json({
        success: false,
        error: 'Post not found'
      });
    }

    // Increment views
    post.views += 1;
    await post.save();

    // Add vote info
    const postObj = post.toObject();
    if (req.user) {
      postObj.userVote = post.upvotes.includes(req.user.id) ? 'up' : 
                        post.downvotes.includes(req.user.id) ? 'down' : null;
      postObj.comments = postObj.comments.map(comment => ({
        ...comment,
        userVote: comment.upvotes?.includes(req.user.id) ? 'up' : null
      }));
    }

    res.status(200).json({
      success: true,
      data: postObj
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Create post
// @route   POST /api/community
exports.createPost = async (req, res, next) => {
  try {
    req.body.author = req.user.id;

    const post = await CommunityPost.create(req.body);

    // Award points
    const user = await User.findById(req.user.id);
    user.gamification.points += 15;
    await user.save();

    const populatedPost = await CommunityPost.findById(post._id)
      .populate('author', 'name college branch avatar');

    res.status(201).json({
      success: true,
      data: populatedPost
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Update post
// @route   PUT /api/community/:id
exports.updatePost = async (req, res, next) => {
  try {
    let post = await CommunityPost.findById(req.params.id);

    if (!post) {
      return res.status(404).json({
        success: false,
        error: 'Post not found'
      });
    }

    // Make sure user is post owner
    if (post.author.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        error: 'Not authorized to update this post'
      });
    }

    post = await CommunityPost.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    }).populate('author', 'name college branch avatar');

    res.status(200).json({
      success: true,
      data: post
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Delete post
// @route   DELETE /api/community/:id
exports.deletePost = async (req, res, next) => {
  try {
    const post = await CommunityPost.findById(req.params.id);

    if (!post) {
      return res.status(404).json({
        success: false,
        error: 'Post not found'
      });
    }

    // Make sure user is post owner or admin
    if (post.author.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        error: 'Not authorized to delete this post'
      });
    }

    await CommunityPost.findByIdAndDelete(req.params.id);

    res.status(200).json({
      success: true,
      message: 'Post deleted'
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Upvote/Downvote post
// @route   POST /api/community/:id/vote
exports.votePost = async (req, res, next) => {
  try {
    const { voteType } = req.body; // 'up' or 'down'
    const post = await CommunityPost.findById(req.params.id);

    if (!post) {
      return res.status(404).json({
        success: false,
        error: 'Post not found'
      });
    }

    // Remove existing votes
    post.upvotes = post.upvotes.filter(id => id.toString() !== req.user.id);
    post.downvotes = post.downvotes.filter(id => id.toString() !== req.user.id);

    // Add new vote
    if (voteType === 'up') {
      post.upvotes.push(req.user.id);
    } else if (voteType === 'down') {
      post.downvotes.push(req.user.id);
    }

    await post.save();

    res.status(200).json({
      success: true,
      data: {
        upvotes: post.upvotes.length,
        downvotes: post.downvotes.length,
        voteCount: post.upvotes.length - post.downvotes.length
      }
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Add comment
// @route   POST /api/community/:id/comment
exports.addComment = async (req, res, next) => {
  try {
    const post = await CommunityPost.findById(req.params.id);

    if (!post) {
      return res.status(404).json({
        success: false,
        error: 'Post not found'
      });
    }

    post.comments.push({
      author: req.user.id,
      content: req.body.content
    });

    await post.save();

    // Award points
    const user = await User.findById(req.user.id);
    user.gamification.points += 5;
    await user.save();

    const updatedPost = await CommunityPost.findById(post._id)
      .populate('comments.author', 'name college branch avatar');

    res.status(200).json({
      success: true,
      data: updatedPost.comments[updatedPost.comments.length - 1]
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Delete comment
// @route   DELETE /api/community/:id/comment/:commentId
exports.deleteComment = async (req, res, next) => {
  try {
    const post = await CommunityPost.findById(req.params.id);

    if (!post) {
      return res.status(404).json({
        success: false,
        error: 'Post not found'
      });
    }

    const comment = post.comments.id(req.params.commentId);

    if (!comment) {
      return res.status(404).json({
        success: false,
        error: 'Comment not found'
      });
    }

    // Make sure user is comment owner or admin
    if (comment.author.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        error: 'Not authorized to delete this comment'
      });
    }

    comment.remove();
    await post.save();

    res.status(200).json({
      success: true,
      message: 'Comment deleted'
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get trending tags
// @route   GET /api/community/tags/trending
exports.getTrendingTags = async (req, res, next) => {
  try {
    const tags = await CommunityPost.aggregate([
      { $unwind: '$tags' },
      { $group: { _id: '$tags', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 20 }
    ]);

    res.status(200).json({
      success: true,
      data: tags
    });
  } catch (err) {
    next(err);
  }
};
