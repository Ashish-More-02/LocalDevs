# 📑 Design doc for LocalDevs

- A small project to connect with fellow developers nearby , similar to tinder , share intrests , build projects , and network together.

## ✨ Feature requirement

1. Create an account / register
2. login 
3. update your profile
4. Feed page - explore page - explore other developer 
5. Send connection request 
6. See our matches
7. See the requests we have sent 
8. see the connection requests we have received from other people


## Tech Stack planning 

- 2 services 
    - Frontend 
    - backend 
- Tech stack for backend : Node.js , mongodb , express.js , mongoose ODM 
- Tech stack for frontend : React

> NOTE : keeping the frontend and backend on the same repo or different repo 
> or deploying the Frontend and backendn seperately does not make an app microservices . 
> seperate deployment is necessary for microservices but not sufficient.


## ⚙️ LLD ( low level design)

### 💿 DB design 
- `User` collection
    - firstname 
    - lastname 
    - email ID 
    - age 
    - gender 

- `ConnectionRequest` collection
    - fromUserId 
    - toUserId 
    - status ( pending or ignored , accepted , or rejected)


### 🛠️ API design 

- REST API ( representational state transfer ) : it is a standard way of creating apis , below are the http methods.
    - `GET` : get data
    - `POST` : send data to server
    - `PUT` : replace the complete object to update 
    - `PATCH` : only update some part of the object
    - `DELETE` : delete the object 

> ✅ = already built

#### 🔐 Auth APIs (`authRouter`, mounted at `/`)
1. ✅ `POST /signup` : create an account (optional profile photo upload)
2. ✅ `POST /signin` : log in to the account, sets a JWT cookie
3. ✅ `POST /logout` : log out of the account
4. ✅ `PATCH /updatepassword` : update the user password

#### 👤 Profile APIs (`userRouter`, mounted at `/api`)
5. ✅ `GET /api/profile` : fetch the profile data of the logged-in user
6. ✅ `PATCH /api/updateuser` : update the profile data of the user (optional new photo)
7. ✅ `DELETE /api/deleteuser` : delete the profile of the user
8. ✅ `POST /api/getoneuser` : get one user by email
9. ✅ `POST /api/getallusers` : get all users

#### 🤝 Connection request APIs (`connectionRequestRouter`)
10. `POST /request/send/interested/:userId` : right swipe, we like the user profile
11. `POST /request/send/ignored/:userId` : left swipe, we don't like the user profile
12. `POST /request/review/accepted/:requestId` : accept a received request
13. `POST /request/review/rejected/:requestId` : reject a received request

#### 📋 User feed and connection APIs
14. `GET /requests/sent` : get all the requests we have sent
15. `GET /requests/received` : get all the requests we have received
16. `GET /connections` : get all connections (matches) of the user
17. `GET /feed` : main API to get other users to show, in batches of a set size
