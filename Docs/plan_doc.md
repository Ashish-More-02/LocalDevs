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

1. `POST/ Signup API` : to create a account 
2. `POST / login` : to login into the account 
3. `POST / profile` : to send profile data and save to DB
4. `GET / getProfileData` : to fetch the profile data of the user
5. `PATCH / updateProfileData` : to update the profile data of the user 
6. `DELETE / deleteProfile` : delete the profile data of the user 
7. `POST / sendRequest` : to send request to other people
8. `POST/ reviewRequest` : to review request from other people 
9. `GET/ requests` : to get all the sent requests 
10. `GET/ connections` : to get all connections for the user 