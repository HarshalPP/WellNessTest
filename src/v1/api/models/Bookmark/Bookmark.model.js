// User Bookmark Schema
const userBookmarkSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  resourceId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'WellnessResource',
    required: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
},{
    timestamps: true
});

const UserBookmarkModel = mongoose.model('Bookmark', userBookmarkSchema);
export default UserBookmarkModel;